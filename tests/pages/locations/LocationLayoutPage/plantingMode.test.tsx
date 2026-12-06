import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { flushBatchedReads } from '../../../test-utils/flushBatchedReads';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn(),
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
      },
      {
        id: 'plant-2',
        identity: {
          name: { primary: 'Albahaca' },
          genus: 'Ocimum',
          family: 'fam-lamiaceae'
        },
        traits: { spacingCm: { min: 20 } }
      }
    ],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 2 }
  })
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);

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
const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('LocationLayoutPage - Planting Mode', () => {
  it('opens botanical catalog palette in context panel upon entering planting mode', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: layoutWithTomato(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    await waitFor(() => {
      expect(
        screen.getByRole('graphics-document', { name: /Plano a escala/ })
      ).toBeInTheDocument();
    });

    const plantingRadio = screen.getByRole('radio', { name: 'Sembrar' });
    await user.click(plantingRadio);

    expect(
      screen.getByRole('heading', { name: 'Catálogo botánico' })
    ).toBeInTheDocument();
  });

  it('renders existing plant instances on placed beds in planting mode', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: layoutWithTomato(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));

    const cropNode = await screen.findByRole('button', {
      name: /Tomate en 30, 30 centímetros/i
    });
    expect(cropNode).toBeInTheDocument();
  });

  it('searches and displays matching plant species in the botanical catalog', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: layoutWithTomato(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));

    const searchInput = screen.getByPlaceholderText(
      'Busca por nombre o especie'
    );
    await user.type(searchInput, 'Tomate');

    expect(
      await screen.findByRole('button', {
        name: 'Sembrar Tomate Corazón de Buey'
      })
    ).toBeInTheDocument();
  });

  it('activates plant for placement when selecting it from the catalog', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: layoutWithTomato(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));

    const searchInput = screen.getByPlaceholderText(
      'Busca por nombre o especie'
    );
    await user.type(searchInput, 'Tomate');

    const plantCard = await screen.findByRole('button', {
      name: 'Sembrar Tomate Corazón de Buey'
    });
    await user.click(plantCard);

    expect(plantCard).toHaveAttribute('aria-pressed', 'true');
  });

  it('preserves canvas transform when switching from view to planting mode without bed selection', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: layoutWithTomato(),
      etag: '"1"'
    });
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });
    const svg = await screen.findByRole('graphics-document', {
      name: /Plano a escala/
    });
    const transformGroup = svg.querySelector('g[transform]');
    const initialTransform = transformGroup?.getAttribute('transform');

    await user.click(screen.getByRole('radio', { name: 'Sembrar' }));

    expect(transformGroup?.getAttribute('transform')).toBe(initialTransform);
  });

  it('preserves canvas transform when returning from planting to view mode without bed selection', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: layoutWithTomato(),
      etag: '"1"'
    });
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });
    const svg = await screen.findByRole('graphics-document', {
      name: /Plano a escala/
    });
    const transformGroup = svg.querySelector('g[transform]');
    const initialTransform = transformGroup?.getAttribute('transform');
    await user.click(screen.getByRole('radio', { name: 'Sembrar' }));

    await user.click(screen.getByRole('radio', { name: 'Ver' }));

    expect(transformGroup?.getAttribute('transform')).toBe(initialTransform);
  });
});

describe('LocationLayoutPage - Planting Mode requests', () => {
  const originalDOMPoint = globalThis.DOMPoint;
  const INSIDE_BED = { clientX: 0, clientY: 300 };
  const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
  const mockedGetRelations = vi.mocked(getPlantRelationsForPlants);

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

  function tapCanvas(canvas: Element): void {
    const pointer = { pointerId: 1, pointerType: 'mouse', ...INSIDE_BED };
    fireEvent.pointerDown(canvas, pointer);
    fireEvent.pointerUp(canvas, pointer);
  }

  async function openPlantingWithLoadedLayout() {
    const user = userEvent.setup();
    mockedGetLocationLayout.mockResolvedValue({
      layout: layoutWithTomato(),
      etag: '"1"'
    });
    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });
    await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));
    await screen.findByRole('button', {
      name: /Tomate en 30, 30 centímetros/i
    });
    await waitFor(() => expect(mockedGetRelations).toHaveBeenCalledTimes(1));
    return user;
  }

  async function sowFromCatalog(
    user: ReturnType<typeof userEvent.setup>,
    plantName: string
  ): Promise<void> {
    await user.type(
      screen.getByPlaceholderText('Busca por nombre o especie'),
      plantName
    );
    await user.click(
      await screen.findByRole('button', { name: `Sembrar ${plantName}` })
    );
    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    tapCanvas(canvas);
    tapCanvas(canvas);
  }

  function serviceCallCounts() {
    return {
      plants: mockedGetPlantsByIds.mock.calls.length,
      relations: mockedGetRelations.mock.calls.length
    };
  }

  beforeEach(() => {
    stubIdentityCanvasGeometry();
  });

  afterEach(() => {
    globalThis.DOMPoint = originalDOMPoint;
    Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
  });

  it('reads only the new plant and its relations when sowing a plant that is not in the layout', async () => {
    const user = await openPlantingWithLoadedLayout();
    mockedGetPlantsByIds.mockClear();
    mockedGetRelations.mockClear();

    await sowFromCatalog(user, 'Albahaca');

    await waitFor(() =>
      expect(mockedGetRelations).toHaveBeenCalledWith(['plant-2'])
    );
    expect(mockedGetPlantsByIds.mock.calls).toEqual([[['plant-2']]]);
    expect(mockedGetRelations.mock.calls).toEqual([[['plant-2']]]);
  });

  it('does not read anything when sowing another crop of a plant already in the layout', async () => {
    const user = await openPlantingWithLoadedLayout();
    const before = serviceCallCounts();

    await sowFromCatalog(user, 'Tomate Corazón de Buey');

    expect(
      screen.getAllByRole('button', { name: /^Tomate/i }).length
    ).toBeGreaterThan(1);
    await flushBatchedReads();
    expect(serviceCallCounts()).toEqual(before);
  });

  it('does not read anything when selecting crops, dragging and zooming', async () => {
    const user = await openPlantingWithLoadedLayout();
    const before = serviceCallCounts();
    const crop = screen.getByRole('button', {
      name: /Tomate en 30, 30 centímetros/i
    });

    await user.click(crop);
    const pointer = { pointerId: 2, pointerType: 'mouse' };
    fireEvent.pointerDown(crop, { ...pointer, clientX: 120, clientY: 230 });
    fireEvent.pointerMove(crop, { ...pointer, clientX: 110, clientY: 240 });
    fireEvent.pointerUp(crop, { ...pointer, clientX: 110, clientY: 240 });
    await user.click(screen.getByRole('button', { name: 'Acercar' }));
    await flushBatchedReads();

    expect(serviceCallCounts()).toEqual(before);
  });
});
