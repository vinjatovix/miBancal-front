import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import {
  batchPlacePlantInstances,
  batchUpdatePlantInstances
} from '../../../../src/services/plantInstances.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import type { CropGrowthStatus } from '../../../../src/types/PlantInstance/PlantInstance';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { buildBatchPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { flushBatchedReads } from '../../../test-utils/flushBatchedReads';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { isInactive } from '../../../test-utils/layoutInteractionPage';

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
  getBedForEdit: vi.fn(async (id: string) => ({
    bed: buildBed({ id }),
    etag: '"1"'
  })),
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

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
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

    const plantingRadio = screen.getByRole('radio', {
      name: MODE_NAMES.plants
    });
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

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );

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

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );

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

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );

    const searchInput = screen.getByPlaceholderText(
      'Busca por nombre o especie'
    );
    await user.type(searchInput, 'Tomate');

    const plantCard = await screen.findByRole('button', {
      name: 'Sembrar Tomate Corazón de Buey'
    });
    await user.click(plantCard);

    expect(
      screen.getByRole('group', { name: 'Colocar Tomate Corazón de Buey' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^Brochas de siembra/ })
    ).toHaveAttribute('aria-pressed', 'true');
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

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.plants }));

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
    await user.click(screen.getByRole('radio', { name: MODE_NAMES.plants }));

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.read }));

    expect(transformGroup?.getAttribute('transform')).toBe(initialTransform);
  });
});

describe('LocationLayoutPage - Planting Mode requests', () => {
  const originalDOMPoint = globalThis.DOMPoint;
  const INSIDE_BED = { clientX: 0, clientY: 300 };
  const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
  const mockedGetRelations = vi.mocked(getPlantRelationsForPlants);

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
    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );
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
    stubPointerCapture();
    const before = serviceCallCounts();
    const crop = screen.getByRole('button', {
      name: /Tomate en 30, 30 centímetros/i
    });

    await user.click(
      screen.getByRole('button', { name: /^Seleccionar y mover en grupo/ })
    );
    await user.click(crop);
    const pointer = { pointerId: 2, pointerType: 'mouse' };
    fireEvent.pointerDown(crop, { ...pointer, clientX: 120, clientY: 230 });
    fireEvent.pointerMove(crop, { ...pointer, clientX: 110, clientY: 240 });
    fireEvent.pointerUp(crop, { ...pointer, clientX: 110, clientY: 240 });
    await user.click(screen.getByRole('button', { name: 'Acercar' }));
    await flushBatchedReads();

    expect(serviceCallCounts()).toEqual(before);
    restorePointerCapture();
  });
});

describe('LocationLayoutPage - crop growth status', () => {
  const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
  const mockedGetRelations = vi.mocked(getPlantRelationsForPlants);
  const mockedBatchUpdate = vi.mocked(batchUpdatePlantInstances);
  const ASSOCIATION_LINE = /Asociación simbiótica entre/;

  function layoutWithTomatoAndBasil(tomatoStatus: CropGrowthStatus) {
    return buildLocationLayout({
      placedBeds: [
        buildPlacedBed({
          crops: [
            buildLayoutCrop({
              id: 'instance-1',
              plantId: 'plant-1',
              position: { x: 30, y: 30 },
              growthStatus: tomatoStatus,
              version: 1
            }),
            buildLayoutCrop({
              id: 'instance-2',
              plantId: 'plant-2',
              position: { x: 30, y: 70 },
              growthStatus: 'growing',
              version: 1
            })
          ]
        })
      ]
    });
  }

  function servePlantsWithBeneficialRelation(): void {
    mockedGetPlantsByIds.mockImplementation((ids) =>
      Promise.resolve(
        new Map(
          ids.map((id) => [
            id,
            {
              id,
              identity: {
                name: { primary: id === 'plant-1' ? 'Tomate' : 'Albahaca' }
              },
              traits: { spacingCm: { min: 20 } }
            }
          ])
        ) as Awaited<ReturnType<typeof getPlantsByIds>>
      )
    );
    mockedGetRelations.mockResolvedValue([
      buildBatchPlantRelation({
        sourcePlantId: 'plant-2',
        targetPlantId: 'plant-1',
        source: { scope: 'plant', value: 'plant-2' },
        target: { scope: 'plant', value: 'plant-1' },
        proximity: { minDistanceCm: 0, maxDistanceCm: 80 }
      })
    ]);
  }

  async function openSelectionWithLayout(tomatoStatus: CropGrowthStatus) {
    const user = userEvent.setup();
    mockedGetLocationLayout.mockResolvedValue({
      layout: layoutWithTomatoAndBasil(tomatoStatus),
      etag: '"1"'
    });
    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });
    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );
    await user.click(
      screen.getByRole('button', { name: /^Seleccionar y mover/ })
    );
    return user;
  }

  function tomatoNode(): HTMLElement {
    return screen.getByRole('button', { name: /^Tomate/ });
  }

  beforeEach(() => {
    servePlantsWithBeneficialRelation();
    stubPointerCapture();
  });

  afterEach(() => {
    restorePointerCapture();
  });

  it('marks a crop as harvested, undoes and redoes it and saves it', async () => {
    const user = await openSelectionWithLayout('planted');
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: ASSOCIATION_LINE })
      ).not.toHaveLength(0)
    );

    await user.click(tomatoNode());
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Estado de Tomate' }),
      'harvested'
    );
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Marcar como Cosechado (cultivo terminado)'
      })
    );

    expect(
      screen.getByRole('button', { name: 'Guardar cambios (1)' })
    ).toBeInTheDocument();
    expect(tomatoNode()).toHaveAccessibleName(
      /Cosechado \(cultivo terminado\)/
    );
    expect(tomatoNode().closest('[class*="--harvested"]')).not.toBeNull();
    expect(
      screen.queryByRole('button', { name: ASSOCIATION_LINE })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(tomatoNode().closest('[class*="--harvested"]')).toBeNull();
    expect(
      screen.getAllByRole('button', { name: ASSOCIATION_LINE })
    ).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Rehacer' }));
    mockedGetLocationLayout.mockResolvedValue({
      layout: layoutWithTomatoAndBasil('harvested'),
      etag: '"2"'
    });
    await user.click(
      screen.getByRole('button', { name: 'Guardar cambios (1)' })
    );

    await waitFor(() =>
      expect(mockedBatchUpdate).toHaveBeenCalledWith({
        items: [{ id: 'instance-1', version: 1, growthStatus: 'harvested' }]
      })
    );
    await waitFor(() =>
      expect(
        isInactive(screen.getByRole('button', { name: 'Guardar cambios' }))
      ).toBe(true)
    );
    await user.click(tomatoNode());
    expect(
      screen.getByRole<HTMLSelectElement>('combobox', {
        name: 'Estado de Tomate'
      }).value
    ).toBe('harvested');
    expect(screen.getByText(/^Estado final/)).toBeInTheDocument();
  });

  async function chooseTomatoStatus(
    user: ReturnType<typeof userEvent.setup>,
    status: CropGrowthStatus
  ): Promise<void> {
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Estado de Tomate' }),
      status
    );
  }

  it('changes between living statuses without confirmation and saves the change', async () => {
    const user = await openSelectionWithLayout('planted');
    await user.click(tomatoNode());

    await chooseTomatoStatus(user, 'growing');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios (1)' })
    ).toBeInTheDocument();

    await chooseTomatoStatus(user, 'planted');
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();

    await chooseTomatoStatus(user, 'growing');
    await user.click(
      screen.getByRole('button', { name: 'Guardar cambios (1)' })
    );

    await waitFor(() =>
      expect(mockedBatchUpdate).toHaveBeenCalledWith({
        items: [{ id: 'instance-1', version: 1, growthStatus: 'growing' }]
      })
    );
  });

  it('restores the saved status when discarding', async () => {
    const user = await openSelectionWithLayout('planted');
    await user.click(tomatoNode());
    await chooseTomatoStatus(user, 'growing');

    await user.click(screen.getByRole('button', { name: 'Descartar cambios' }));
    await user.click(
      within(
        screen.getByRole('alertdialog', { name: '¿Descartar cambios?' })
      ).getByRole('button', { name: 'Descartar' })
    );

    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();
    await user.click(tomatoNode());
    expect(
      screen.getByRole<HTMLSelectElement>('combobox', {
        name: 'Estado de Tomate'
      }).value
    ).toBe('planted');
  });

  it('warns before leaving planting mode with only a status change pending', async () => {
    const user = await openSelectionWithLayout('planted');
    await user.click(tomatoNode());
    await chooseTomatoStatus(user, 'growing');

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.read }));

    expect(
      screen.getByRole('alertdialog', { name: '¿Descartar cambios?' })
    ).toBeInTheDocument();
  });

  it('announces a concurrent change and keeps the other pending changes after reloading', async () => {
    const user = await openSelectionWithLayout('planted');
    await user.click(tomatoNode());
    await chooseTomatoStatus(user, 'growing');
    await user.click(screen.getByRole('button', { name: /^Albahaca/ }));
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Estado de Albahaca' }),
      'seeded'
    );
    mockedBatchUpdate.mockRejectedValueOnce(new PreconditionFailedError());
    mockedGetLocationLayout.mockResolvedValue({
      layout: layoutWithTomatoAndBasil('dead'),
      etag: '"2"'
    });

    await user.click(
      screen.getByRole('button', { name: 'Guardar cambios (2)' })
    );

    const toasts = await screen.findByRole('region', {
      name: 'Notificaciones del sistema'
    });
    await waitFor(() =>
      expect(toasts).toHaveTextContent(/Algún cultivo cambió en otro sitio/)
    );
    expect(toasts).toHaveAttribute('aria-live', 'polite');
    expect(toasts.textContent).not.toMatch(/\b4\d\d\b/);
    await waitFor(() => expect(tomatoNode()).toHaveAccessibleName(/Muerto/));
    expect(
      screen.getByRole('button', { name: 'Guardar cambios (1)' })
    ).toBeInTheDocument();
  });

  it('keeps the crop selected when closing the confirmation with Escape', async () => {
    const user = await openSelectionWithLayout('planted');
    await user.click(tomatoNode());
    await chooseTomatoStatus(user, 'dead');

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    const control = screen.getByRole<HTMLSelectElement>('combobox', {
      name: 'Estado de Tomate'
    });
    expect(control.value).toBe('planted');
    expect(control).toHaveFocus();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();
  });

  it('marks several selected crops as dead in one step and saves one item per crop', async () => {
    const user = await openSelectionWithLayout('planted');
    await user.click(tomatoNode());
    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('button', { name: /^Albahaca/ }));
    await user.keyboard('{/Shift}');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Estado de 2 cultivos' }),
      'dead'
    );
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Marcar como Muerto'
      })
    );
    expect(
      screen.getByRole('button', { name: 'Guardar cambios (2)' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Rehacer' }));
    await user.click(
      screen.getByRole('button', { name: 'Guardar cambios (2)' })
    );

    await waitFor(() =>
      expect(mockedBatchUpdate).toHaveBeenCalledWith({
        items: [
          { id: 'instance-1', version: 1, growthStatus: 'dead' },
          { id: 'instance-2', version: 1, growthStatus: 'dead' }
        ]
      })
    );
  });
});

describe('LocationLayoutPage - Planting Mode by bed type', () => {
  const originalDOMPoint = globalThis.DOMPoint;
  const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);
  const SEEDLINGS = 50;

  async function openPlantingIn(bedType: 'seedbed' | 'in_ground') {
    const user = userEvent.setup();
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayout({
        placedBeds: [
          buildPlacedBed({
            bedType,
            position: { x: 0, y: 0 },
            rotation: 0,
            crops: []
          })
        ],
        unplacedBeds: []
      }),
      etag: '"1"'
    });
    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });
    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );
    await user.type(
      await screen.findByPlaceholderText('Busca por nombre o especie'),
      'Albahaca'
    );
    await user.click(
      await screen.findByRole('button', { name: 'Sembrar Albahaca' })
    );
    return user;
  }

  function tapCanvasAt(clientX: number, clientY: number): void {
    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    const pointer = { pointerId: 1, pointerType: 'mouse', clientX, clientY };
    fireEvent.pointerDown(canvas, pointer);
    fireEvent.pointerUp(canvas, pointer);
  }

  function sowCloseTogether(): void {
    for (let index = 0; index < SEEDLINGS; index += 1) {
      tapCanvasAt(10 + (index % 10) * 2, 10 + Math.floor(index / 10) * 2);
    }
  }

  async function saveAndReadSownStatuses(
    user: ReturnType<typeof userEvent.setup>
  ): Promise<readonly (CropGrowthStatus | undefined)[]> {
    await user.click(
      screen.getAllByRole('button', { name: /^Guardar cambios/ })[0]
    );
    await waitFor(() => expect(mockedBatchPlace).toHaveBeenCalledTimes(1));
    return mockedBatchPlace.mock.calls[0][0].items.map(
      (item) => item.growthStatus
    );
  }

  beforeEach(() => {
    stubIdentityCanvasGeometry();
  });

  afterEach(() => {
    globalThis.DOMPoint = originalDOMPoint;
    Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
  });

  it('sows fifty seedlings closer than their spacing in one seeded batch', async () => {
    const user = await openPlantingIn('seedbed');
    tapCanvasAt(100, 200);

    expect(
      screen.queryByRole('button', { name: 'Doble hilera' })
    ).not.toBeInTheDocument();
    sowCloseTogether();

    const statuses = await saveAndReadSownStatuses(user);
    expect(statuses).toHaveLength(SEEDLINGS);
    expect(new Set(statuses)).toEqual(new Set(['seeded']));
  }, 15_000);

  it('discards the brush stroke when the browser cancels the touch', async () => {
    await openPlantingIn('in_ground');
    tapCanvasAt(100, 200);
    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    const finger = {
      pointerId: 7,
      pointerType: 'touch',
      clientX: 10,
      clientY: 10
    };

    fireEvent.pointerDown(canvas, finger);
    expect(canvas.querySelector('.bed-brush-preview-layer')).not.toBeNull();

    fireEvent.pointerCancel(canvas, finger);

    expect(canvas.querySelector('.bed-brush-preview-layer')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /^Guardar cambios \(/ })
    ).toBeNull();
  });

  it('keeps the spacing, the brushes and the planted status in a bed in the ground', async () => {
    const user = await openPlantingIn('in_ground');
    tapCanvasAt(100, 200);

    expect(
      screen.getByRole('button', { name: 'Doble hilera' })
    ).toBeInTheDocument();
    sowCloseTogether();

    const statuses = await saveAndReadSownStatuses(user);
    expect(statuses).toEqual(['planted']);
  });
});
