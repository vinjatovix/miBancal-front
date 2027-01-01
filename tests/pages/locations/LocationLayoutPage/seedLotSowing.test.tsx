import '../../../../src/i18n/messages/seeds';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';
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
  updateLocation: vi.fn()
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn(),
  getSeedLot: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn().mockResolvedValue({
    id: 'seedbed-1',
    name: 'Semillero',
    bedType: 'seedbed',
    shape: 'rectangle',
    width: 100,
    height: 100
  }),
  getBedList: vi.fn(),
  updateBed: vi.fn(),
  copyBed: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  })
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(
    new Map([
      [
        'plant-1',
        {
          id: 'plant-1',
          identity: {
            name: { primary: 'Tomate' },
            family: 'fam-solanaceae'
          },
          traits: { spacingCm: { min: 40 } }
        }
      ]
    ])
  ),
  getPlantById: vi.fn().mockResolvedValue({
    id: 'plant-1',
    identity: {
      name: { primary: 'Tomate' },
      family: 'fam-solanaceae'
    },
    traits: { spacingCm: { min: 40 } },
    phenology: {
      sowing: {
        seedsPerHole: { min: 3 }
      }
    }
  }),
  getPlantList: vi.fn().mockResolvedValue({
    data: [
      {
        id: 'plant-1',
        identity: {
          name: { primary: 'Tomate' },
          family: 'fam-solanaceae'
        },
        traits: { spacingCm: { min: 40 } }
      }
    ],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 1 }
  })
}));

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../../../src/services/plantInstances.service')
    >()),
    batchPlacePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    getAllPlantInstancesByBeds: vi.fn().mockResolvedValue({ data: [] }),
    batchRemovePlantInstances: vi.fn().mockResolvedValue(undefined),
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] })
  })
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);
const mockedGetAllSeedLotsByPlant = vi.mocked(getAllSeedLotsByPlant);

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

function tapCanvasAt(
  canvas: HTMLElement,
  clientX: number,
  clientY: number
): void {
  const pointer = { pointerId: 1, pointerType: 'mouse', clientX, clientY };
  fireEvent.pointerDown(canvas, pointer);
  fireEvent.pointerUp(canvas, pointer);
}

function seedbedLayout() {
  return buildLocationLayout({
    placedBeds: [
      buildPlacedBed({
        id: 'seedbed-1',
        name: 'Semillero',
        bedType: 'seedbed',
        position: { x: 0, y: 0 },
        width: 100,
        height: 100,
        rotation: 0,
        crops: []
      })
    ],
    unplacedBeds: []
  });
}

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout?bed=seedbed-1';

describe('seedLotSowing integration', () => {
  const lot1 = buildSeedLot({
    id: 'lot-1',
    plantId: 'plant-1',
    variety: 'Tomate Raf',
    season: '2026',
    expiresAt: '2027-12-31'
  });
  const lot2 = buildSeedLot({
    id: 'lot-2',
    plantId: 'plant-1',
    variety: 'Tomate Cherry',
    season: '2026',
    expiresAt: '2028-12-31'
  });

  beforeEach(() => {
    vi.clearAllMocks();
    stubPointerCapture();
    stubIdentityCanvasGeometry();
    mockedGetLocationLayout.mockResolvedValue({
      layout: seedbedLayout(),
      etag: '"1"'
    });
    mockedGetAllSeedLotsByPlant.mockResolvedValue([lot1, lot2]);
  });

  afterEach(() => {
    restorePointerCapture();
    vi.restoreAllMocks();
  });

  it('sends each hole with its chosen seedLotId when placing with different lots', async () => {
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );
    const searchInput = screen.getByPlaceholderText(
      'Busca por nombre o especie'
    );
    await user.type(searchInput, 'Tomate');
    await user.click(
      await screen.findByRole('button', { name: 'Sembrar Tomate' })
    );

    const lotSelect = await screen.findByLabelText('Lote de semilla');
    await user.selectOptions(lotSelect, 'lot-1');

    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    tapCanvasAt(canvas, 20, 20);

    await user.selectOptions(lotSelect, 'lot-2');
    tapCanvasAt(canvas, 40, 20);

    await user.click(
      screen.getAllByRole('button', { name: /^Guardar cambios/ })[0]
    );

    await waitFor(() => {
      expect(mockedBatchPlace).toHaveBeenCalledTimes(1);
    });

    const placedItems = mockedBatchPlace.mock.calls[0][0].items;
    expect(placedItems).toHaveLength(6);

    const hole1Items = placedItems.filter(
      (item) => (item.position?.x ?? 0) < 30
    );
    const hole2Items = placedItems.filter(
      (item) => (item.position?.x ?? 0) >= 30
    );

    expect(hole1Items).toHaveLength(3);
    expect(hole2Items).toHaveLength(3);
    expect(hole1Items.every((item) => item.seedLotId === 'lot-1')).toBe(true);
    expect(hole2Items.every((item) => item.seedLotId === 'lot-2')).toBe(true);
  });

  it('preserves pending planting on seed lot rejection and sends items without lot when Ninguno is chosen', async () => {
    const user = userEvent.setup();
    mockedBatchPlace
      .mockRejectedValueOnce(
        new ApiError('Bad request', 400, {
          'items.0.seedLotId': 'Lote no disponible'
        })
      )
      .mockResolvedValueOnce({ data: [] });

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );
    const searchInput = screen.getByPlaceholderText(
      'Busca por nombre o especie'
    );
    await user.type(searchInput, 'Tomate');
    await user.click(
      await screen.findByRole('button', { name: 'Sembrar Tomate' })
    );

    const lotSelect = await screen.findByLabelText('Lote de semilla');
    await user.selectOptions(lotSelect, 'lot-1');

    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    tapCanvasAt(canvas, 20, 20);

    await user.click(
      screen.getAllByRole('button', { name: /^Guardar cambios/ })[0]
    );

    expect(
      await screen.findByText('Lote de semilla no disponible')
    ).toBeInTheDocument();

    const marks = canvas.querySelectorAll('.hole-mark-node');
    expect(marks).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    await waitFor(() => {
      expect(
        screen.queryByText('Lote de semilla no disponible')
      ).not.toBeInTheDocument();
    });

    await user.click(
      screen.getAllByRole('button', { name: /^Guardar cambios/ })[0]
    );

    await waitFor(() => {
      expect(mockedBatchPlace).toHaveBeenCalledTimes(2);
    });

    const secondSaveItems = mockedBatchPlace.mock.calls[1][0].items;
    expect(secondSaveItems).toHaveLength(3);
    expect(secondSaveItems.every((item) => item.seedLotId === undefined)).toBe(
      true
    );
  });
});
