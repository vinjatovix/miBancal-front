import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import type { LocationLayoutResponse } from '../../../../src/types/Location/LocationLayout';
import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildLocationLayoutSummary,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn(),
  updateLocationLayout: vi.fn()
}));

vi.mock('../../../../src/services/greenhouses.service', () => ({
  createGreenhouse: vi.fn(),
  updateGreenhouse: vi.fn(),
  deleteGreenhouse: vi.fn(),
  greenhouseEntityTag: (version: number) => `"${version}"`
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(new Map()),
  getPlantList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 0 }
  })
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedUpdateLocationLayout = vi.mocked(updateLocationLayout);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const GREENHOUSE_ID = '66666666-6666-4666-8666-666666666661';
const FREE_ID = '66666666-6666-4666-8666-666666666662';
const MOUSE = { pointerId: 1, pointerType: 'mouse' } as const;

function inside(id: string, name: string, x: number, y: number) {
  return buildPlacedBed({
    id,
    name,
    width: 100,
    height: 50,
    position: { x, y },
    rotation: 0
  });
}

const BED_IDS = [
  '55555555-5555-4555-8555-555555555551',
  '55555555-5555-4555-8555-555555555552',
  '55555555-5555-4555-8555-555555555553'
] as const;
const OUTSIDE_ID = '55555555-5555-4555-8555-555555555554';

function buildLayout(
  overrides: Partial<LocationLayoutResponse> = {}
): LocationLayoutResponse {
  return buildLocationLayout({
    location: buildLocationLayoutSummary({ width: 3000, height: 2000 }),
    placedBeds: [
      inside(BED_IDS[0], 'Tomates', 30, 30),
      inside(BED_IDS[1], 'Lechugas', 210, 60),
      inside(BED_IDS[2], 'Pepinos', 390, 150),
      buildPlacedBed({
        id: OUTSIDE_ID,
        name: 'Exterior',
        width: 100,
        height: 50,
        position: { x: 900, y: 100 },
        rotation: 0,
        environment: 'outdoor'
      })
    ],
    unplacedBeds: [],
    greenhouses: [
      buildGreenhouseSummary({
        id: GREENHOUSE_ID,
        name: 'Norte',
        position: { x: 0, y: 0 }
      })
    ],
    ...overrides
  });
}

async function openPositionMode(layout: LocationLayoutResponse) {
  mockedGetLocationLayout.mockResolvedValue({ layout, etag: '"1"' });
  const user = userEvent.setup();
  const view = renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE
  });
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.position })
  );
  return { user, ...view };
}

function wall(container: HTMLElement): Element {
  const element = container.querySelector(
    `[data-greenhouse-id="${GREENHOUSE_ID}"] .layout-greenhouse__wall-hit`
  );
  if (!element) throw new Error('greenhouse wall not drawn');
  return element;
}

function dragWall(container: HTMLElement, dx: number, dy: number) {
  const element = wall(container);
  fireEvent.pointerDown(element, { ...MOUSE, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(element, { ...MOUSE, clientX: dx, clientY: dy });
  fireEvent.pointerUp(element, { ...MOUSE, clientX: dx, clientY: dy });
}

function saveButton(): HTMLElement {
  return screen.getAllByRole('button', { name: 'Guardar cambios' })[0]!;
}

beforeEach(() => {
  vi.clearAllMocks();
  stubPointerCapture();
});

afterEach(() => {
  restorePointerCapture();
});

describe('moving and rotating a greenhouse from the location layout', () => {
  it('saves the greenhouse and the three beds inside it in one request, without a rotation', async () => {
    const layout = buildLayout();
    mockedUpdateLocationLayout.mockResolvedValue({ layout, etag: '"2"' });
    const { user, container } = await openPositionMode(layout);

    dragWall(container, 300, 150);
    await user.click(saveButton());

    await waitFor(() => expect(mockedUpdateLocationLayout).toHaveBeenCalled());
    expect(mockedUpdateLocationLayout).toHaveBeenCalledTimes(1);
    const [locationId, body, etag] =
      mockedUpdateLocationLayout.mock.calls[0] ?? [];
    expect(locationId).toBe('loc-1');
    expect(etag).toBe('"1"');
    const [greenhouse] = body?.greenhouses ?? [];
    const offset = greenhouse?.position;
    expect(greenhouse?.id).toBe(GREENHOUSE_ID);
    expect(offset?.x).toBeGreaterThan(0);
    expect(offset?.y).toBeGreaterThan(0);
    expect(offset!.x % 30).toBe(0);
    const original = [
      [BED_IDS[0], 30, 30],
      [BED_IDS[1], 210, 60],
      [BED_IDS[2], 390, 150]
    ] as const;
    expect(body?.beds).toEqual(
      original.map(([id, x, y]) => ({
        id,
        position: { x: x + offset!.x, y: y + offset!.y }
      }))
    );
    expect(JSON.stringify(body)).not.toContain('rotation');
    expect(body?.beds?.some((bed) => bed.id === OUTSIDE_ID)).toBe(false);
  });

  it('turns the greenhouse and its beds ninety degrees with R', async () => {
    const layout = buildLayout();
    mockedUpdateLocationLayout.mockResolvedValue({ layout, etag: '"2"' });
    const { user } = await openPositionMode(layout);

    await user.click(
      screen.getByRole('button', {
        name: 'Invernadero Norte, 600 × 300 cm'
      })
    );
    await user.keyboard('r');
    await user.click(saveButton());

    await waitFor(() => expect(mockedUpdateLocationLayout).toHaveBeenCalled());
    const body = mockedUpdateLocationLayout.mock.calls[0]?.[1];
    expect(body?.greenhouses).toEqual([
      { id: GREENHOUSE_ID, position: { x: 0, y: 0 }, rotation: 90 }
    ]);
    expect(body?.beds?.map((bed) => bed.rotation)).toEqual([90, 90, 90]);
  });

  it('turns the greenhouse and its beds ninety degrees from the Girar menu action', async () => {
    const layout = buildLayout();
    mockedUpdateLocationLayout.mockResolvedValue({ layout, etag: '"2"' });
    const { user } = await openPositionMode(layout);

    await user.click(
      screen.getByRole('button', { name: 'Invernadero Norte, 600 × 300 cm' })
    );
    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Norte' })
    );
    await user.click(
      within(screen.getByRole('menu')).getByRole('menuitem', { name: /^Girar/ })
    );
    await user.click(saveButton());

    await waitFor(() => expect(mockedUpdateLocationLayout).toHaveBeenCalled());
    const body = mockedUpdateLocationLayout.mock.calls[0]?.[1];
    expect(body?.greenhouses).toEqual([
      { id: GREENHOUSE_ID, position: { x: 0, y: 0 }, rotation: 90 }
    ]);
    expect(body?.beds?.map((bed) => bed.rotation)).toEqual([90, 90, 90]);
  });

  it('turns the focused greenhouse one degree with ] even when another is selected', async () => {
    const layout = buildLayout({
      greenhouses: [
        ...buildLayout().greenhouses,
        buildGreenhouseSummary({
          id: FREE_ID,
          name: 'Sur',
          position: { x: 1200, y: 0 }
        })
      ]
    });
    mockedUpdateLocationLayout.mockResolvedValue({ layout, etag: '"2"' });
    const { user } = await openPositionMode(layout);

    await user.click(
      screen.getByRole('button', { name: 'Invernadero Norte, 600 × 300 cm' })
    );
    fireEvent.keyDown(
      screen.getByRole('button', { name: 'Invernadero Sur, 600 × 300 cm' }),
      { key: ']' }
    );
    await user.click(saveButton());

    await waitFor(() => expect(mockedUpdateLocationLayout).toHaveBeenCalled());
    const body = mockedUpdateLocationLayout.mock.calls[0]?.[1];
    expect(body?.greenhouses).toEqual([
      { id: FREE_ID, position: { x: 1200, y: 0 }, rotation: 1 }
    ]);
  });

  it('announces the environment change of a bed moved into the greenhouse', async () => {
    const layout = buildLayout();
    const saved = buildLayout({
      placedBeds: layout.placedBeds.map((bed) =>
        bed.id === OUTSIDE_ID ? { ...bed, environment: 'greenhouse' } : bed
      )
    });
    mockedUpdateLocationLayout.mockResolvedValue({
      layout: saved,
      etag: '"2"'
    });
    const { user } = await openPositionMode(layout);

    const bed = screen.getByRole('button', { name: /^Bancal Exterior,/ });
    fireEvent.pointerDown(bed, { ...MOUSE, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(bed, { ...MOUSE, clientX: -800, clientY: 0 });
    fireEvent.pointerUp(bed, { ...MOUSE, clientX: -800, clientY: 0 });
    await user.click(saveButton());

    expect(
      await screen.findByText('El bancal «Exterior» pasa a «Invernadero».')
    ).toBeInTheDocument();
  });

  it('offers edit, rotate, unplace and delete for the selected greenhouse', async () => {
    const { user } = await openPositionMode(buildLayout());

    await user.click(
      screen.getByRole('button', { name: 'Invernadero Norte, 600 × 300 cm' })
    );
    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Norte' })
    );

    const menu = screen.getByRole('menu');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.querySelector('.bed-actions-menu__text > span'))
        .map((label) => label?.textContent)
    ).toEqual(['Editar', 'Girar', 'Sacar del plano', 'Borrar']);
  });

  it('offers to place a greenhouse that is not on the plan', async () => {
    const layout = buildLayout({
      greenhouses: [
        ...buildLayout().greenhouses,
        buildGreenhouseSummary({
          id: FREE_ID,
          name: 'Sur',
          position: null
        })
      ]
    });
    const { user } = await openPositionMode(layout);

    await user.click(
      screen.getByRole('button', { name: 'Colocar el invernadero Sur' })
    );

    expect(
      await screen.findByRole('button', {
        name: 'Invernadero Sur, 600 × 300 cm'
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Colocar el invernadero Sur' })
    ).toBeNull();
  });
});
