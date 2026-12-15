import '../../../../src/i18n/messages/seeds';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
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
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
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
          identity: { name: { primary: 'Tomate' } },
          traits: { spacingCm: { min: 40 } }
        }
      ]
    ])
  ),
  getPlantById: vi.fn().mockResolvedValue({
    id: 'plant-1',
    identity: { name: { primary: 'Tomate' } },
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
        identity: { name: { primary: 'Tomate' } },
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
    batchRemovePlantInstances: vi.fn().mockResolvedValue(undefined),
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] })
  })
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);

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

function hitAreaReach(canvas: HTMLElement): number {
  const points = (
    canvas
      .querySelector('polygon.hole-mark-node__hit')
      ?.getAttribute('points') ?? ''
  )
    .split(' ')
    .map((pair) => pair.split(',').map(Number));
  return Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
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

function groundBedLayout() {
  return buildLocationLayout({
    placedBeds: [
      buildPlacedBed({
        id: 'ground-1',
        name: 'Bancal Suelo',
        bedType: 'in_ground',
        position: { x: 0, y: 0 },
        width: 100,
        height: 100,
        crops: []
      })
    ]
  });
}

const PATH = '/locations/:id/layout';

describe('holeSowing integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubPointerCapture();
    stubIdentityCanvasGeometry();
  });

  afterEach(() => {
    restorePointerCapture();
    vi.restoreAllMocks();
  });

  it('renders hole marks, submits 12 items in 4 holes on save, and removing a seed leaves 2', async () => {
    const user = userEvent.setup();
    mockedGetLocationLayout.mockImplementation(async () => {
      if (mockedBatchPlace.mock.calls.length > 0) {
        const items = mockedBatchPlace.mock.calls[0][0].items;
        return {
          layout: buildLocationLayout({
            placedBeds: [
              buildPlacedBed({
                id: 'seedbed-1',
                name: 'Semillero',
                bedType: 'seedbed',
                position: { x: 0, y: 0 },
                width: 100,
                height: 100,
                rotation: 0,
                crops: items.map((item, index) =>
                  buildLayoutCrop({
                    id: `saved-${index}`,
                    plantId: item.plantId,
                    holeId: item.holeId,
                    position: item.position
                  })
                )
              })
            ],
            unplacedBeds: []
          }),
          etag: '"1"'
        };
      }
      return { layout: seedbedLayout(), etag: '"1"' };
    });

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: '/locations/loc-1/layout?bed=seedbed-1',
      initialToken: VALID_TEST_TOKEN
    });

    await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));

    const searchInput = screen.getByPlaceholderText(
      'Busca por nombre o especie'
    );
    await user.type(searchInput, 'Tomate');
    await user.click(
      await screen.findByRole('button', { name: 'Sembrar Tomate' })
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Semillas por golpe')).toHaveValue(3);
    });

    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });

    tapCanvasAt(canvas, 20, 20);
    tapCanvasAt(canvas, 40, 20);
    tapCanvasAt(canvas, 60, 20);
    tapCanvasAt(canvas, 80, 20);

    const marks = canvas.querySelectorAll('.hole-mark-node');
    expect(marks).toHaveLength(4);
    expect(marks[0]).toHaveAccessibleName('Golpe de 3 semillas');

    await user.click(
      screen.getAllByRole('button', { name: /^Guardar cambios/ })[0]
    );

    await waitFor(() => {
      expect(mockedBatchPlace).toHaveBeenCalledTimes(1);
    });

    const placedItems = mockedBatchPlace.mock.calls[0][0].items;
    expect(placedItems).toHaveLength(12);

    const distinctHoles = new Set(placedItems.map((i) => i.holeId));
    expect(distinctHoles.size).toBe(4);

    await user.click(
      screen.getByRole('button', { name: /^Brochas de siembra/ })
    );
    tapCanvasAt(canvas, 20, 40);

    await user.click(
      screen.getByRole('button', { name: /^Seleccionar y mover/ })
    );
    const marksAfterFifth = canvas.querySelectorAll('.hole-mark-node');
    const newMark = marksAfterFifth[marksAfterFifth.length - 1];
    fireEvent.click(newMark);

    await waitFor(() => {
      expect(screen.getByText('Golpe de semillas (3)')).toBeInTheDocument();
    });

    const removeButtons = screen.getAllByRole('button', { name: 'Quitar' });
    fireEvent.click(removeButtons[0]);

    await waitFor(() => {
      expect(newMark).toHaveAccessibleName('Golpe de 2 semillas');
    });
  });

  it('narrows hole hit areas to the mark while sowing and widens them to select', async () => {
    const user = userEvent.setup();
    mockedGetLocationLayout.mockResolvedValue({
      layout: seedbedLayout(),
      etag: '"1"'
    });
    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: '/locations/loc-1/layout?bed=seedbed-1',
      initialToken: VALID_TEST_TOKEN
    });
    await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));
    await user.type(
      screen.getByPlaceholderText('Busca por nombre o especie'),
      'Tomate'
    );
    await user.click(
      await screen.findByRole('button', { name: 'Sembrar Tomate' })
    );
    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    tapCanvasAt(canvas, 20, 20);

    expect(hitAreaReach(canvas)).toBeLessThan(1.6);

    await user.click(
      screen.getByRole('button', { name: /^Seleccionar y mover/ })
    );

    expect(hitAreaReach(canvas)).toBeGreaterThan(1.6);
  });

  it('does not display Semillas por golpe in a bed that is not a seedbed', async () => {
    const user = userEvent.setup();
    mockedGetLocationLayout.mockResolvedValue({
      layout: groundBedLayout(),
      etag: '"1"'
    });

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: '/locations/loc-1/layout?bed=ground-1',
      initialToken: VALID_TEST_TOKEN
    });

    await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));

    const searchInput = screen.getByPlaceholderText(
      'Busca por nombre o especie'
    );
    await user.type(searchInput, 'Tomate');
    await user.click(
      await screen.findByRole('button', { name: 'Sembrar Tomate' })
    );

    expect(
      screen.queryByLabelText('Semillas por golpe')
    ).not.toBeInTheDocument();
  });

  it('paints hole marks when reloading a layout with existing holes and duplicated bed', async () => {
    const layout = buildLocationLayout({
      placedBeds: [
        buildPlacedBed({
          id: 'seedbed-existing',
          name: 'Semillero Existente',
          bedType: 'seedbed',
          crops: [
            buildLayoutCrop({
              id: 'c1',
              plantId: 'plant-1',
              holeId: 'hole-99',
              position: { x: 30, y: 30 }
            }),
            buildLayoutCrop({
              id: 'c2',
              plantId: 'plant-1',
              holeId: 'hole-99',
              position: { x: 30.2, y: 30 }
            }),
            buildLayoutCrop({
              id: 'c3',
              plantId: 'plant-1',
              holeId: 'hole-99',
              position: { x: 30.1, y: 30.3 }
            })
          ]
        }),
        buildPlacedBed({
          id: 'seedbed-copy',
          name: 'Semillero Copia',
          bedType: 'seedbed',
          position: { x: 150, y: 0 },
          crops: [
            buildLayoutCrop({
              id: 'c4',
              plantId: 'plant-1',
              holeId: 'hole-100',
              position: { x: 30, y: 30 }
            }),
            buildLayoutCrop({
              id: 'c5',
              plantId: 'plant-1',
              holeId: 'hole-100',
              position: { x: 30.2, y: 30 }
            }),
            buildLayoutCrop({
              id: 'c6',
              plantId: 'plant-1',
              holeId: 'hole-100',
              position: { x: 30.1, y: 30.3 }
            })
          ]
        })
      ]
    });
    mockedGetLocationLayout.mockResolvedValue({ layout, etag: '"1"' });

    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: '/locations/loc-1/layout?bed=seedbed-existing',
      initialToken: VALID_TEST_TOKEN
    });

    await waitFor(() => {
      expect(
        screen.getByText('Disposición de Huerto de casa')
      ).toBeInTheDocument();
    });

    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    const marks = canvas.querySelectorAll('.hole-mark-node');
    expect(marks).toHaveLength(2);
    expect(marks[0]).toHaveAccessibleName('Golpe de 3 semillas');
    expect(marks[1]).toHaveAccessibleName('Golpe de 3 semillas');
  });
});
