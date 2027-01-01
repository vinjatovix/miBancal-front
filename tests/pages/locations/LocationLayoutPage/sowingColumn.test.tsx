import '../../../../src/i18n/messages/seeds';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances
} from '../../../../src/services/plantInstances.service';
import {
  getAllSeedLotsByPlant,
  getSeedLot
} from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { todayCalendarDate } from '../../../../src/shared/utils/todayCalendarDate';
import { CROP_END_REASONS } from '../../../../src/types/PlantInstance/PlantInstance';
import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildLayoutCrop,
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
import { isInactive } from '../../../test-utils/layoutInteractionPage';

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

vi.mock('../../../../src/services/plants.service', () => {
  const tomato = {
    id: 'plant-1',
    identity: { name: { primary: 'Tomate' } },
    traits: { spacingCm: { min: 40 } }
  };
  return {
    getPlantsByIds: vi.fn().mockResolvedValue(new Map([['plant-1', tomato]])),
    getPlantById: vi.fn().mockResolvedValue({
      ...tomato,
      phenology: { sowing: { seedsPerHole: { min: 3 } } }
    }),
    getPlantList: vi.fn().mockResolvedValue({
      data: [tomato],
      pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 1 }
    })
  };
});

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
const mockedBatchRemove = vi.mocked(batchRemovePlantInstances);
const mockedGetAllSeedLotsByPlant = vi.mocked(getAllSeedLotsByPlant);
const mockedGetSeedLot = vi.mocked(getSeedLot);

const PATH = '/locations/:id/layout';
const SELECTED_SEEDBED = '?bed=seedbed-1';
const CATALOG = 'Catálogo botánico';
const COLUMN = 'Panel de cultivos';
const HOLE_CARD = /Golpe de semillas/;
const SOWING_CONTROLS = 'Colocar Tomate';
const SEEDS_PER_HOLE = 'Semillas por golpe';
const PATTERNS = 'Brochas de siembra';
const NOT_GERMINATED = 'No germinó';
const SURPLUS = 'Germinó, pero sobraba';
const THINNING_REJECTED =
  'Una semilla marcada como «No germinó» ya había germinado o se trasplantó. Deshaz ese aclareo y elige «Germinó, pero sobraba». Luego guarda de nuevo.';

const lot = buildSeedLot({
  id: 'lot-1',
  plantId: 'plant-1',
  variety: 'Tomate Raf',
  season: '2026',
  expiresAt: '2027-12-31'
});

type User = ReturnType<typeof userEvent.setup>;

function catalogColumn(): HTMLElement {
  return screen.getByRole('region', { name: COLUMN });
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

function coarsePointerQuery(query: string) {
  return {
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  };
}

const desktopMatchMedia = window.matchMedia;

function emulateCoarsePointer(): void {
  window.matchMedia = vi.fn(coarsePointerQuery);
}

function seedbed(crops: readonly LayoutCrop[] = []): PlacedBedSummary {
  return buildPlacedBed({
    id: 'seedbed-1',
    name: 'Semillero',
    bedType: 'seedbed',
    position: { x: 0, y: 0 },
    width: 100,
    height: 100,
    rotation: 0,
    crops: [...crops]
  });
}

function groundBed(crops: readonly LayoutCrop[] = []): PlacedBedSummary {
  return buildPlacedBed({
    id: 'ground-1',
    name: 'Bancal Suelo',
    bedType: 'in_ground',
    position: { x: 200, y: 0 },
    width: 100,
    height: 100,
    rotation: 0,
    crops: [...crops]
  });
}

function savedHole(): readonly LayoutCrop[] {
  return Array.from({ length: 20 }, (_, index) =>
    buildLayoutCrop({
      id: `seed-${index + 1}`,
      plantId: 'plant-1',
      holeId: 'hole-1',
      seedLotId: 'lot-1',
      growthStatus: 'seeded',
      position: { x: 30 + index * 0.01, y: 30 }
    })
  );
}

function serveBeds(beds: readonly PlacedBedSummary[]): void {
  mockedGetLocationLayout.mockResolvedValue({
    layout: buildLocationLayout({ placedBeds: [...beds], unplacedBeds: [] }),
    etag: '"1"'
  });
}

async function openPlanting(
  beds: readonly PlacedBedSummary[],
  bedQuery = ''
): Promise<User> {
  const user = userEvent.setup();
  serveBeds(beds);
  renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: `/locations/loc-1/layout${bedQuery}`,
    initialToken: VALID_TEST_TOKEN
  });
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.plants })
  );
  return user;
}

async function openTouchCatalog(user: User): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Catálogo' }));
}

async function chooseTomato(user: User): Promise<void> {
  await user.type(
    screen.getByPlaceholderText('Busca por nombre o especie'),
    'Tomate'
  );
  await user.click(
    await screen.findByRole('button', { name: 'Sembrar Tomate' })
  );
}

async function pickSelectTool(user: User): Promise<void> {
  await user.click(
    screen.getByRole('button', { name: /^Seleccionar y mover/ })
  );
}

async function pickBrushTool(user: User): Promise<void> {
  await user.click(screen.getByRole('button', { name: /^Brochas de siembra/ }));
}

function canvas(): HTMLElement {
  return screen.getByRole('graphics-document', { name: /Plano a escala/ });
}

function tapCanvasAt(clientX: number, clientY: number): void {
  const pointer = { pointerId: 1, pointerType: 'mouse', clientX, clientY };
  fireEvent.pointerDown(canvas(), pointer);
  fireEvent.pointerUp(canvas(), pointer);
}

function findInSelectionBar(text: string | RegExp): Promise<HTMLElement> {
  return within(
    screen.getByRole('toolbar', { name: 'Acciones de selección' })
  ).findByText(text);
}

async function selectSavedHole(
  user: User,
  countText: string | RegExp = '20 plantas seleccionadas'
): Promise<void> {
  await pickSelectTool(user);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Golpe de 20 semillas' })
  );
  await findInSelectionBar(countText);
}

async function thinSecondSeedAs(
  user: User,
  reason: string,
  remaining = 19
): Promise<void> {
  const card = within(catalogColumn()).getByRole('region', {
    name: HOLE_CARD
  });
  await user.click(
    within(card).getAllByRole('button', { name: 'Aclarar…' })[1]
  );
  const dialog = screen.getByRole('dialog', {
    name: 'Aclarar una semilla de Tomate'
  });
  await user.click(within(dialog).getByRole('radio', { name: reason }));
  await user.click(within(dialog).getByRole('button', { name: 'Aclarar' }));
  await findInSelectionBar(`${remaining} plantas seleccionadas`);
}

async function saveThinningRejectedByGermination(user: User): Promise<void> {
  mockedBatchRemove.mockRejectedValueOnce(
    new ApiError('Validation failed', 400, {
      'items.0.reason': 'The crop has already germinated'
    })
  );
  await user.click(screen.getByRole('button', { name: 'Guardar cambios (1)' }));
  await screen.findByText(THINNING_REJECTED);
}

describe('sowing column', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubPointerCapture();
    stubIdentityCanvasGeometry();
    mockedGetAllSeedLotsByPlant.mockResolvedValue([lot]);
    mockedGetSeedLot.mockResolvedValue(lot);
  });

  afterEach(() => {
    window.matchMedia = desktopMatchMedia;
    restorePointerCapture();
    vi.restoreAllMocks();
  });

  describe('hole card on desktop', () => {
    it('shows the selected hole once, with the data of its seeds', async () => {
      const user = await openPlanting([seedbed(savedHole())]);

      await selectSavedHole(user);

      expect(
        within(catalogColumn()).getByRole('region', { name: HOLE_CARD })
      ).toBeInTheDocument();
      expect(screen.getAllByRole('region', { name: HOLE_CARD })).toHaveLength(
        1
      );
      expect(
        screen.getByRole('region', { name: 'Datos del cultivo' })
      ).toBeInTheDocument();
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    });

    it('lists every seed of a 20 seed hole', async () => {
      const user = await openPlanting([seedbed(savedHole())]);

      await selectSavedHole(user);

      const card = within(catalogColumn()).getByRole('region', {
        name: HOLE_CARD
      });
      expect(within(card).getAllByRole('listitem')).toHaveLength(20);
      expect(within(card).getByText('Semilla 20')).toBeInTheDocument();
    });

    it('removes a new seed from the hole', async () => {
      const user = await openPlanting([seedbed()], SELECTED_SEEDBED);
      await chooseTomato(user);
      await waitFor(() => {
        expect(screen.getByLabelText(SEEDS_PER_HOLE)).toHaveValue(3);
      });
      tapCanvasAt(20, 20);
      await pickSelectTool(user);
      const mark = screen.getByRole('button', { name: 'Golpe de 3 semillas' });
      fireEvent.click(mark);

      const card = await within(catalogColumn()).findByRole('region', {
        name: HOLE_CARD
      });
      await user.click(
        within(card).getAllByRole('button', { name: 'Borrar' })[0]
      );

      await waitFor(() => {
        expect(mark).toHaveAccessibleName('Golpe de 2 semillas');
      });
      const remaining = within(catalogColumn()).getByRole('region', {
        name: HOLE_CARD
      });
      expect(within(remaining).getAllByRole('listitem')).toHaveLength(2);
    });

    it('keeps the rest of the hole selected after thinning one saved seed', async () => {
      const user = await openPlanting([seedbed(savedHole())]);
      await selectSavedHole(user);

      await thinSecondSeedAs(user, NOT_GERMINATED);

      expect(
        within(
          within(catalogColumn()).getByRole('region', { name: HOLE_CARD })
        ).getAllByRole('listitem')
      ).toHaveLength(19);
    });

    it('saves the reason of a thinned seed', async () => {
      const crops = savedHole().map((crop) => ({ ...crop, version: 4 }));
      const user = await openPlanting([seedbed(crops)]);
      await selectSavedHole(user);
      await thinSecondSeedAs(user, NOT_GERMINATED);
      serveBeds([seedbed(crops.filter(({ id }) => id !== 'seed-2'))]);

      await user.click(
        screen.getByRole('button', { name: 'Guardar cambios (1)' })
      );

      await waitFor(() =>
        expect(mockedBatchRemove).toHaveBeenCalledExactlyOnceWith({
          items: [{ id: 'seed-2', version: 4, reason: 'not_germinated' }]
        })
      );
      await waitFor(() =>
        expect(
          isInactive(screen.getByRole('button', { name: 'Guardar cambios' }))
        ).toBe(true)
      );
    });

    it('saves two seeds thinned on the same day in one request', async () => {
      const crops = savedHole().map((crop) => ({ ...crop, version: 4 }));
      const user = await openPlanting([seedbed(crops)]);
      await selectSavedHole(user);
      await thinSecondSeedAs(user, SURPLUS);
      await thinSecondSeedAs(user, SURPLUS, 18);

      await user.click(
        screen.getByRole('button', { name: 'Guardar cambios (2)' })
      );

      await waitFor(() =>
        expect(mockedBatchRemove).toHaveBeenCalledExactlyOnceWith({
          items: ['seed-2', 'seed-3'].map((id) => ({
            id,
            version: 4,
            reason: CROP_END_REASONS.thinned,
            endedAt: todayCalendarDate()
          }))
        })
      );
    });

    it('explains a thinning rejected by germination and keeps it pending', async () => {
      const user = await openPlanting([seedbed(savedHole())]);
      await selectSavedHole(user);
      await thinSecondSeedAs(user, NOT_GERMINATED);

      await saveThinningRejectedByGermination(user);

      expect(
        within(
          screen.getByRole('region', { name: 'Notificaciones del sistema' })
        ).getByText(THINNING_REJECTED)
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Golpe de 19 semillas' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Guardar cambios (1)' })
      ).toBeEnabled();
    });

    it('recovers the seed when a rejected thinning is undone', async () => {
      const user = await openPlanting([seedbed(savedHole())]);
      await selectSavedHole(user);
      await thinSecondSeedAs(user, NOT_GERMINATED);
      await saveThinningRejectedByGermination(user);

      await user.click(screen.getByRole('button', { name: 'Deshacer' }));

      expect(
        await screen.findByRole('button', { name: 'Golpe de 20 semillas' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Guardar cambios' })
      ).toBeDisabled();
    });

    it('saves the seed as surplus after undoing a rejected thinning', async () => {
      const crops = savedHole().map((crop) => ({ ...crop, version: 4 }));
      const user = await openPlanting([seedbed(crops)]);
      await selectSavedHole(user);
      await thinSecondSeedAs(user, NOT_GERMINATED);
      await saveThinningRejectedByGermination(user);
      await user.click(screen.getByRole('button', { name: 'Deshacer' }));
      await selectSavedHole(user);
      await thinSecondSeedAs(user, SURPLUS);
      serveBeds([seedbed(crops.filter(({ id }) => id !== 'seed-2'))]);

      await user.click(
        screen.getByRole('button', { name: 'Guardar cambios (1)' })
      );

      await waitFor(() =>
        expect(mockedBatchRemove).toHaveBeenLastCalledWith({
          items: [
            {
              id: 'seed-2',
              version: 4,
              reason: CROP_END_REASONS.thinned,
              endedAt: todayCalendarDate()
            }
          ]
        })
      );
      expect(mockedBatchRemove).toHaveBeenCalledTimes(2);
      await waitFor(() =>
        expect(
          isInactive(screen.getByRole('button', { name: 'Guardar cambios' }))
        ).toBe(true)
      );
    });

    it('hides the card when the selection is cleared', async () => {
      const user = await openPlanting([seedbed(savedHole())]);
      await selectSavedHole(user);

      await user.click(
        screen.getByRole('button', { name: /^Limpiar selección/ })
      );

      expect(
        screen.queryByRole('region', { name: HOLE_CARD })
      ).not.toBeInTheDocument();
    });

    it('shows no card for several crops that are not a hole', async () => {
      const user = await openPlanting([
        groundBed([
          buildLayoutCrop({
            id: 'crop-a',
            plantId: 'plant-1',
            seedLotId: 'lot-1',
            position: { x: 20, y: 20 }
          }),
          buildLayoutCrop({
            id: 'crop-b',
            plantId: 'plant-1',
            seedLotId: 'lot-1',
            position: { x: 70, y: 70 }
          })
        ])
      ]);
      await pickSelectTool(user);
      const [first, second] = await screen.findAllByRole('button', {
        name: /^Tomate/
      });

      await user.click(first);
      await user.keyboard('{Shift>}');
      await user.click(second);
      await user.keyboard('{/Shift}');

      expect(
        await findInSelectionBar('2 plantas seleccionadas')
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('region', { name: HOLE_CARD })
      ).not.toBeInTheDocument();
    });
  });

  describe('hole card on mobile', () => {
    it('keeps the card out of the catalog', async () => {
      emulateCoarsePointer();
      const user = await openPlanting([seedbed(savedHole())]);

      await selectSavedHole(user, /^20 cultivos/);

      const card = screen.getByRole('region', { name: HOLE_CARD });
      const catalogs = screen.queryAllByRole('region', { name: CATALOG });
      expect(catalogs.some((catalog) => catalog.contains(card))).toBe(false);
    });
  });

  describe('sowing controls on desktop', () => {
    it('shows one block with the day and the seeds in the column of a seedbed', async () => {
      const user = await openPlanting([seedbed()]);

      await chooseTomato(user);

      const block = await screen.findByRole('group', { name: SOWING_CONTROLS });
      expect(catalogColumn()).toContainElement(block);
      expect(
        within(block).getByLabelText('Día de siembra')
      ).toBeInTheDocument();
      expect(within(block).getByLabelText(SEEDS_PER_HOLE)).toBeInTheDocument();
    });

    it('hides the controls with the select tool', async () => {
      const user = await openPlanting([seedbed()]);
      await chooseTomato(user);
      await screen.findByRole('group', { name: SOWING_CONTROLS });

      await pickSelectTool(user);

      expect(
        screen.queryByRole('group', { name: SOWING_CONTROLS })
      ).not.toBeInTheDocument();
      expect(screen.queryByLabelText(SEEDS_PER_HOLE)).not.toBeInTheDocument();
    });

    it('goes back to the catalog with the button to change the plant', async () => {
      const user = await openPlanting([seedbed()]);
      await chooseTomato(user);
      await screen.findByRole('group', { name: SOWING_CONTROLS });

      await user.click(screen.getByRole('button', { name: 'Cambiar planta' }));

      expect(
        screen.queryByRole('group', { name: SOWING_CONTROLS })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Sembrar Tomate' })
      ).toHaveAttribute('aria-pressed', 'false');
    });

    it('shows the block with the day but no seeds in a bed in the ground', async () => {
      const user = await openPlanting([groundBed()]);

      await chooseTomato(user);

      const block = await screen.findByRole('group', { name: SOWING_CONTROLS });
      expect(within(block).getByLabelText('Día de siembra')).toBeVisible();
      expect(screen.queryByLabelText(SEEDS_PER_HOLE)).not.toBeInTheDocument();
    });

    it('requests the seed lots of the plant while the controls are shown', async () => {
      const user = await openPlanting([seedbed()]);

      await chooseTomato(user);

      await waitFor(() => {
        expect(mockedGetAllSeedLotsByPlant).toHaveBeenCalledWith(
          'plant-1',
          undefined
        );
      });
    });

    it('requests no seed lots in a bed in the ground', async () => {
      const user = await openPlanting([groundBed()]);

      await chooseTomato(user);
      await screen.findByRole('toolbar', { name: PATTERNS });

      expect(mockedGetAllSeedLotsByPlant).not.toHaveBeenCalled();
    });

    it('shows no controls with several beds and none selected', async () => {
      const user = await openPlanting([seedbed(), groundBed()]);

      await chooseTomato(user);

      expect(screen.queryByLabelText(SEEDS_PER_HOLE)).not.toBeInTheDocument();
    });

    it('sows a hole with the seeds and the lot chosen in the column', async () => {
      const user = await openPlanting([seedbed()], SELECTED_SEEDBED);
      await chooseTomato(user);
      const controls = await within(catalogColumn()).findByRole('group', {
        name: SOWING_CONTROLS
      });
      const seeds = within(controls).getByRole('spinbutton', {
        name: SEEDS_PER_HOLE
      });
      await waitFor(() => {
        expect(seeds).toHaveValue(3);
      });

      await user.clear(seeds);
      await user.type(seeds, '4');
      await user.selectOptions(
        await within(controls).findByRole('combobox', {
          name: 'Lote de semilla'
        }),
        'lot-1'
      );
      tapCanvasAt(20, 20);
      await user.click(
        screen.getAllByRole('button', { name: /^Guardar cambios/ })[0]
      );

      await waitFor(() => {
        expect(mockedBatchPlace).toHaveBeenCalledTimes(1);
      });
      const items = mockedBatchPlace.mock.calls[0][0].items;
      expect(items).toHaveLength(4);
      expect(items.every((item) => item.seedLotId === 'lot-1')).toBe(true);
    });
  });

  describe('sowing controls on mobile', () => {
    it('keeps the controls out of the reopened catalog', async () => {
      emulateCoarsePointer();
      const user = await openPlanting([seedbed()]);
      await openTouchCatalog(user);
      await chooseTomato(user);

      await openTouchCatalog(user);

      const [seeds, ...duplicates] = screen.getAllByRole('spinbutton', {
        name: SEEDS_PER_HOLE
      });
      expect(duplicates).toHaveLength(0);
      expect(
        screen.getByRole('dialog', { name: CATALOG })
      ).not.toContainElement(seeds);
    });

    it('hides the controls with the select tool', async () => {
      emulateCoarsePointer();
      const user = await openPlanting([seedbed()]);
      await openTouchCatalog(user);
      await chooseTomato(user);
      await screen.findByRole('spinbutton', { name: SEEDS_PER_HOLE });

      await pickSelectTool(user);

      expect(
        screen.queryByRole('spinbutton', { name: SEEDS_PER_HOLE })
      ).not.toBeInTheDocument();
    });
  });

  describe('brush pattern bar', () => {
    it('is not shown with a seedbed and the brush', async () => {
      const user = await openPlanting([seedbed()]);

      await pickBrushTool(user);

      expect(
        screen.queryByRole('toolbar', { name: PATTERNS })
      ).not.toBeInTheDocument();
    });

    it('offers the four patterns in a bed in the ground', async () => {
      const user = await openPlanting([groundBed()]);
      await pickBrushTool(user);

      const toolbar = await screen.findByRole('toolbar', { name: PATTERNS });

      expect(within(toolbar).getAllByRole('button')).toHaveLength(4);
    });

    it('sows one hole per tap in a seedbed', async () => {
      const user = await openPlanting([seedbed()], SELECTED_SEEDBED);
      await chooseTomato(user);
      await waitFor(() => {
        expect(screen.getByLabelText(SEEDS_PER_HOLE)).toHaveValue(3);
      });

      tapCanvasAt(20, 20);
      tapCanvasAt(60, 20);

      expect(
        screen.getAllByRole('button', { name: 'Golpe de 3 semillas' })
      ).toHaveLength(2);
    });

    it('is not shown on mobile with a seedbed', async () => {
      emulateCoarsePointer();
      const user = await openPlanting([seedbed()]);

      await pickBrushTool(user);

      expect(
        screen.queryByRole('toolbar', { name: PATTERNS })
      ).not.toBeInTheDocument();
    });
  });

  it('shows no controls when going back to the brush after releasing the plant', async () => {
    const user = await openPlanting([seedbed()]);
    await chooseTomato(user);
    await pickSelectTool(user);

    await pickBrushTool(user);

    expect(
      screen.queryByRole('group', { name: SOWING_CONTROLS })
    ).not.toBeInTheDocument();
  });
});
