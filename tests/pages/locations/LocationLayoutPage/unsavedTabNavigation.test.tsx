import { QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getAnomalyOutlook,
  getLocationForEdit,
  getLocationLayout,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import { getWeatherForecast } from '../../../../src/services/weather.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../../../src/shared/auth/session';
import { ThemeProvider } from '../../../../src/shared/theme';
import { ToastProvider } from '../../../../src/shared/toast/ToastContext';
import { toastStore } from '../../../../src/shared/toast/toastStore';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildAnomalyOutlook } from '../../../fixtures/locations/buildAnomalyOutlook';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { buildWeatherForecast } from '../../../fixtures/weather/buildWeather';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';

vi.mock('../../../../src/services/locations.service', () => ({
  getAnomalyOutlook: vi.fn(),
  getLocationLayout: vi.fn(),
  getLocationForEdit: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn(),
  updateLocationLayout: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(async (id: string) => ({
    bed: buildBed({ id }),
    etag: '"1"'
  })),
  getBedList: vi.fn().mockResolvedValue([]),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(
    new Map([
      [
        'plant-1',
        {
          id: 'plant-1',
          identity: { name: { primary: 'Tomate' } },
          traits: { spacingCm: { min: 40 } }
        }
      ]
    ])
  ),
  getPlantList: vi.fn().mockResolvedValue({
    data: [
      {
        id: 'plant-1',
        identity: {
          name: { primary: 'Tomate Corazón de Buey' },
          genus: 'Solanum',
          family: 'fam-solanaceae'
        },
        traits: { spacingCm: { min: 40 } }
      }
    ],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 1 }
  })
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

vi.mock('../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn(),
  getWeatherHistory: vi.fn()
}));

const ROUTE = '/locations/loc-1/layout';
const BED_ID = '22222222-2222-4222-8222-222222222221';
const BED_NAME = /^Bancal Bancal Tomates 1,/;
const ONE_BLOCKER_WARNING = 'A router only supports one blocker at a time';
const originalDOMPoint = globalThis.DOMPoint;

function layoutWithTomato() {
  return buildLocationLayout({
    placedBeds: [
      buildPlacedBed({
        crops: [
          buildLayoutCrop({
            id: 'instance-1',
            plantId: 'plant-1',
            position: { x: 30, y: 30 },
            growthStatus: 'planted',
            version: 1
          })
        ]
      })
    ]
  });
}

function stubIdentityCanvasGeometry(): void {
  class IdentityDOMPoint {
    x: number;
    y: number;
    constructor(x = 0, y = 0) {
      this.x = x;
      this.y = y;
    }
    matrixTransform(): { x: number; y: number } {
      return { x: this.x, y: this.y };
    }
  }
  globalThis.DOMPoint = IdentityDOMPoint as unknown as typeof DOMPoint;
  Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
    configurable: true,
    value: () => ({ inverse: () => ({}) })
  });
}

function renderLocationRouter(
  initialEntries: string[] = [ROUTE],
  initialIndex = initialEntries.length - 1
) {
  toastStore.clearToasts();
  setStoredToken(VALID_TEST_TOKEN);
  const router = createMemoryRouter(
    [
      { path: '/locations/:id/layout', element: <LocationLayoutPage /> },
      { path: '/plants', element: <p>PLANTS</p> }
    ],
    { initialEntries, initialIndex }
  );
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>
        <ThemeProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
  return { router, user: userEvent.setup() };
}

function bedShapeTransform(): string | null {
  return (
    screen
      .getByRole('button', { name: BED_NAME })
      .querySelector('g[transform]')
      ?.getAttribute('transform') ?? null
  );
}

async function rotateBedInPositionMode(
  user: ReturnType<typeof userEvent.setup>
): Promise<string | null> {
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.position })
  );
  const bed = screen.getByRole('button', { name: BED_NAME });
  const savedTransform = bedShapeTransform();
  fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });
  fireEvent.pointerUp(bed, { pointerId: 1, clientX: 0, clientY: 0 });
  await user.keyboard('r');
  await waitFor(() => expect(bedShapeTransform()).not.toBe(savedTransform));
  return savedTransform;
}

function discardDialogs(): HTMLElement[] {
  return screen.queryAllByRole('alertdialog');
}

async function findDiscardButton(): Promise<HTMLElement> {
  return within(await screen.findByRole('alertdialog')).getByRole('button', {
    name: 'Descartar cambios'
  });
}

async function confirmDiscard(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await findDiscardButton());
}

function expectSelectedTab(name: string): void {
  expect(screen.getByRole('tab', { name })).toHaveAttribute(
    'aria-selected',
    'true'
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getLocationLayout).mockResolvedValue({
    layout: layoutWithTomato(),
    etag: '"1"'
  });
  vi.mocked(getLocationForEdit).mockResolvedValue({
    location: buildLocation({
      id: 'loc-1',
      latitude: 40.4168,
      longitude: -3.7038
    }),
    etag: '"1"'
  });
  vi.mocked(getWeatherForecast).mockResolvedValue(buildWeatherForecast());
  vi.mocked(getAnomalyOutlook).mockResolvedValue(buildAnomalyOutlook());
  stubPointerCapture();
});

afterEach(() => {
  restorePointerCapture();
  globalThis.DOMPoint = originalDOMPoint;
  Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
  vi.restoreAllMocks();
});

describe('Location layout - unsaved changes on tab navigation', () => {
  it('opens the discard dialog once when switching to the weather tab', async () => {
    const { user } = renderLocationRouter();
    await rotateBedInPositionMode(user);

    await user.click(screen.getByRole('tab', { name: 'Clima' }));

    expect(await findDiscardButton()).toBeInTheDocument();
    expect(discardDialogs()).toHaveLength(1);
  });

  it('shows the requested tab after discarding and restores the saved layout', async () => {
    const { user } = renderLocationRouter();
    const savedTransform = await rotateBedInPositionMode(user);

    await user.click(screen.getByRole('tab', { name: 'Clima' }));
    await confirmDiscard(user);

    await waitFor(() => expectSelectedTab('Clima'));
    await user.click(
      screen.getByRole('tab', { name: 'Plagas y enfermedades' })
    );
    await waitFor(() => expectSelectedTab('Plagas y enfermedades'));
    expect(discardDialogs()).toHaveLength(0);

    await user.click(screen.getByRole('tab', { name: 'Plano' }));
    await waitFor(() => expectSelectedTab('Plano'));
    expect(discardDialogs()).toHaveLength(0);
    expect(bedShapeTransform()).toBe(savedTransform);
  });

  it('leaves no pending save or discard action after discarding', async () => {
    const { user } = renderLocationRouter();
    await rotateBedInPositionMode(user);

    await user.click(screen.getByRole('tab', { name: 'Clima' }));
    await confirmDiscard(user);
    await waitFor(() => expectSelectedTab('Clima'));
    await user.click(screen.getByRole('tab', { name: 'Plano' }));

    expect(
      screen.queryByRole('button', { name: /^Guardar cambios \(\d+\)$/ })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Descartar cambios' })
    ).toBeDisabled();
  });

  it('keeps the layout tab and the moved bed when the user keeps editing', async () => {
    const { user } = renderLocationRouter();
    const savedTransform = await rotateBedInPositionMode(user);

    await user.click(screen.getByRole('tab', { name: 'Clima' }));
    await user.click(
      await screen.findByRole('button', { name: 'Continuar editando' })
    );

    expectSelectedTab('Plano');
    expect(bedShapeTransform()).not.toBe(savedTransform);
  });

  it('drops the pending sowings when discarding on a tab change', async () => {
    stubIdentityCanvasGeometry();
    const { user } = renderLocationRouter();
    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );
    await screen.findByRole('button', { name: /^Tomate en 30, 30/ });
    await user.type(
      screen.getByPlaceholderText('Busca por nombre o especie'),
      'Tomate Corazón de Buey'
    );
    await user.click(
      await screen.findByRole('button', {
        name: 'Sembrar Tomate Corazón de Buey'
      })
    );
    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    const pointer = {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 0,
      clientY: 300
    };
    fireEvent.pointerDown(canvas, pointer);
    fireEvent.pointerUp(canvas, pointer);
    fireEvent.pointerDown(canvas, pointer);
    fireEvent.pointerUp(canvas, pointer);
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: /^Tomate/ }).length
      ).toBeGreaterThan(1)
    );

    await user.click(screen.getByRole('tab', { name: 'Clima' }));
    await confirmDiscard(user);
    await waitFor(() => expectSelectedTab('Clima'));
    await user.click(screen.getByRole('tab', { name: 'Plano' }));

    expect(screen.getAllByRole('button', { name: /^Tomate/ })).toHaveLength(1);
  });

  it('shows the saved layout when coming back after leaving to another page', async () => {
    const { router, user } = renderLocationRouter();
    const savedTransform = await rotateBedInPositionMode(user);

    await act(() => router.navigate('/plants'));
    await confirmDiscard(user);
    expect(await screen.findByText('PLANTS')).toBeInTheDocument();

    await act(() => router.navigate(ROUTE));

    await screen.findByRole('button', { name: BED_NAME });
    expect(bedShapeTransform()).toBe(savedTransform);
  });

  it('registers a single navigation blocker', async () => {
    const warn = vi.spyOn(console, 'warn');
    const { user } = renderLocationRouter();
    await rotateBedInPositionMode(user);

    await user.click(screen.getByRole('tab', { name: 'Clima' }));
    await confirmDiscard(user);
    await waitFor(() => expectSelectedTab('Clima'));

    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.filter((m) => m.includes(ONE_BLOCKER_WARNING))).toEqual([]);
  });

  it('deselects the bed without the dialog when only the bed parameter changes', async () => {
    const { router, user } = renderLocationRouter([`${ROUTE}?bed=${BED_ID}`]);
    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.position })
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: BED_NAME })).toHaveAttribute(
        'aria-pressed',
        'true'
      )
    );
    await user.keyboard('r');
    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });

    const pointer = { pointerId: 2, pointerType: 'mouse', clientX: 5 };
    fireEvent.pointerDown(canvas, { ...pointer, clientY: 5 });
    fireEvent.pointerUp(canvas, { ...pointer, clientY: 5 });

    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(discardDialogs()).toHaveLength(0);
    expect(screen.getByRole('button', { name: BED_NAME })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('shows the weather tab without the dialog while a save is running', async () => {
    vi.mocked(updateLocationLayout).mockReturnValue(new Promise(() => {}));
    const { user } = renderLocationRouter();
    await rotateBedInPositionMode(user);

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await user.click(screen.getByRole('tab', { name: 'Clima' }));

    await waitFor(() => expectSelectedTab('Clima'));
    expect(discardDialogs()).toHaveLength(0);
  });

  it('opens the discard dialog once on the browser back button', async () => {
    const { router, user } = renderLocationRouter(['/plants', ROUTE]);
    await rotateBedInPositionMode(user);

    await act(async () => {
      void router.navigate(-1);
    });

    expect(await findDiscardButton()).toBeInTheDocument();
    expect(discardDialogs()).toHaveLength(1);
  });

  it('shows the saved layout after discarding on the browser back button', async () => {
    const { router, user } = renderLocationRouter(['/plants', ROUTE]);
    const savedTransform = await rotateBedInPositionMode(user);

    await act(async () => {
      void router.navigate(-1);
    });
    await confirmDiscard(user);
    expect(await screen.findByText('PLANTS')).toBeInTheDocument();

    await act(() => router.navigate(ROUTE));

    await screen.findByRole('button', { name: BED_NAME });
    expect(bedShapeTransform()).toBe(savedTransform);
  });
});
