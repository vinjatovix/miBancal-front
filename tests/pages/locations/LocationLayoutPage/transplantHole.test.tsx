import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import {
  getBedForEdit,
  getBedList
} from '../../../../src/services/beds.service';
import { transplantPlantInstances } from '../../../../src/services/plantInstances.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import type { Bed, BedType } from '../../../../src/types/Bed/Bed';
import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';
import { tapAt } from '../../../test-utils/layoutInteractionPage';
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

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn(),
  getPlantList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 0 }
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
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    transplantPlantInstances: vi.fn()
  })
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
const mockedGetBedList = vi.mocked(getBedList);
const mockedTransplant = vi.mocked(transplantPlantInstances);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const SEEDBED_ID = '22222222-2222-4222-8222-222222222221';
const POT_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_SEEDBED_ID = '22222222-2222-4222-8222-222222222223';
const HOLE_ID = '66666666-6666-4666-8666-666666666661';
const SEED_IDS = [
  '44444444-4444-4444-8444-444444444441',
  '44444444-4444-4444-8444-444444444442',
  '44444444-4444-4444-8444-444444444443'
];

function seed(index: number, overrides: Partial<LayoutCrop> = {}): LayoutCrop {
  return buildLayoutCrop({
    id: SEED_IDS[index],
    plantId: 'plant-1',
    holeId: HOLE_ID,
    position: { x: 30 + index * 0.2, y: 30 },
    version: index + 1,
    enteredAt: '2026-12-01',
    ...overrides
  });
}

const HOLE = [seed(0), seed(1), seed(2)];

function bed(
  id: string,
  name: string,
  x: number,
  bedType: PlacedBedSummary['bedType'],
  crops: readonly LayoutCrop[]
): PlacedBedSummary {
  return buildPlacedBed({
    id,
    name,
    width: 100,
    height: 100,
    position: { x, y: 0 },
    rotation: 0,
    bedType,
    crops
  });
}

interface Garden {
  readonly seedbed?: readonly LayoutCrop[];
  readonly pot?: readonly LayoutCrop[];
  readonly otherSeedbed?: readonly LayoutCrop[];
}

function layoutOf(garden: Garden) {
  return buildLocationLayout({
    placedBeds: [
      bed(SEEDBED_ID, 'Semillero', 0, 'seedbed', garden.seedbed ?? HOLE),
      bed(POT_ID, 'Maceta azul', 200, 'container', garden.pot ?? []),
      bed(
        OTHER_SEEDBED_ID,
        'Semillero nuevo',
        400,
        'seedbed',
        garden.otherSeedbed ?? []
      )
    ]
  });
}

function apiBed(id: string, name: string, bedType: BedType, x: number): Bed {
  return buildBed({
    id,
    name,
    bedType,
    locationId: 'loc-1',
    location: { id: 'loc-1', name: 'Huerto de casa' },
    position: { x, y: 0 }
  });
}

const API_BEDS = [
  apiBed(SEEDBED_ID, 'Semillero', 'seedbed', 0),
  apiBed(POT_ID, 'Maceta azul', 'container', 200),
  apiBed(OTHER_SEEDBED_ID, 'Semillero nuevo', 'seedbed', 400)
];

function servePlants(): void {
  mockedGetPlantsByIds.mockImplementation((ids) =>
    Promise.resolve(
      new Map(
        ids.map((id) => [
          id,
          {
            id,
            identity: { name: { primary: 'Lechuga' } },
            traits: { spacingCm: { min: 20 } }
          }
        ])
      ) as Awaited<ReturnType<typeof getPlantsByIds>>
    )
  );
}

type User = ReturnType<typeof userEvent.setup>;

const CROP_OR_HOLE = /^(Lechuga|Golpe de)/;

async function openSelection(garden: Garden = {}): Promise<User> {
  mockedGetLocationLayout.mockResolvedValue({
    layout: layoutOf(garden),
    etag: '"1"'
  });
  renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE,
    initialToken: VALID_TEST_TOKEN
  });
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.plants })
  );
  await user.click(
    screen.getByRole('button', { name: /^Seleccionar y mover/ })
  );
  await screen.findAllByRole('button', { name: CROP_OR_HOLE });
  return user;
}

function cropButtons(): HTMLElement[] {
  return screen.getAllByRole('button', { name: CROP_OR_HOLE });
}

async function selectHole(user: User): Promise<void> {
  await user.click(screen.getByRole('button', { name: /^Golpe de/ }));
}

function seedsGroup(): HTMLElement {
  return screen.getByRole('group', { name: 'Semillas para trasplantar' });
}

async function markSeeds(
  user: User,
  ...numbers: readonly number[]
): Promise<void> {
  for (const n of numbers) {
    await user.click(
      within(seedsGroup()).getByRole('checkbox', {
        name: `Trasplantar la semilla ${n}`
      })
    );
  }
}

function transplantButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Trasplantar' });
}

async function transplantToPotUnplaced(user: User): Promise<void> {
  await user.click(transplantButton());
  const dialog = await screen.findByRole('dialog');
  await user.click(
    await within(dialog).findByRole('radio', { name: /^Maceta azul/ })
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Dejar sin colocar' })
  );
}

function sentIds(): readonly string[] {
  return mockedTransplant.mock.calls[0][0].items.map((item) => item.id);
}

function selectedCountText(count: number): HTMLElement {
  return within(screen.getByRole('toolbar', { name: /acciones/i })).getByText(
    count === 1 ? '1 planta seleccionada' : `${count} plantas seleccionadas`
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  servePlants();
  mockedGetBedList.mockResolvedValue(API_BEDS);
  vi.mocked(getBedForEdit).mockImplementation(async (id) => ({
    bed: buildBed({ id }),
    etag: '"bed"'
  }));
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  restoreCanvasGeometry();
  vi.useRealTimers();
});

describe('LocationLayoutPage - transplanting seeds of a hole', () => {
  it('offers a mark for each living seed of a saved hole', async () => {
    const user = await openSelection({
      seedbed: [seed(0), seed(1, { growthStatus: 'dead' }), seed(2)]
    });

    await selectHole(user);

    expect(
      within(seedsGroup())
        .getAllByRole('checkbox')
        .map((box) => box.getAttribute('aria-label'))
    ).toEqual(['Trasplantar la semilla 1', 'Trasplantar la semilla 3']);
  });

  it('offers the transplant button with a marked seed', async () => {
    const user = await openSelection();
    await selectHole(user);

    await markSeeds(user, 2);

    expect(transplantButton()).not.toHaveAttribute('aria-disabled');
    expect(
      screen.getByText('1 semilla marcada para trasplantar')
    ).toBeInTheDocument();
  });

  it('transplants only the two marked seeds', async () => {
    mockedTransplant.mockResolvedValue([]);
    const user = await openSelection();
    await selectHole(user);
    await markSeeds(user, 1, 3);

    await transplantToPotUnplaced(user);

    await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
    expect(sentIds()).toEqual([SEED_IDS[0], SEED_IDS[2]]);
  });

  it('leaves the source hole with two seeds after the reload', async () => {
    mockedTransplant.mockResolvedValue([]);
    const user = await openSelection();
    await selectHole(user);
    await markSeeds(user, 2);
    mockedGetLocationLayout.mockResolvedValue({
      layout: layoutOf({ seedbed: [seed(0), seed(2)], pot: [seed(1)] }),
      etag: '"2"'
    });

    await transplantToPotUnplaced(user);

    await waitFor(() =>
      expect(
        screen
          .getByRole('graphics-document', { name: /Plano a escala/ })
          .querySelector('.hole-mark-node')
      ).toHaveAccessibleName('Golpe de 2 semillas')
    );
  });

  it('transplants every living seed of a whole hole selected in the plan', async () => {
    mockedTransplant.mockResolvedValue([]);
    const user = await openSelection();
    await selectHole(user);

    await transplantToPotUnplaced(user);

    await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
    expect(sentIds()).toEqual(SEED_IDS);
  });

  it('leaves in the hole the seed that was not placed and selects it', async () => {
    mockedTransplant.mockResolvedValue([]);
    const hole = [seed(0), seed(1)];
    const user = await openSelection({ seedbed: hole });
    await selectHole(user);
    await user.click(transplantButton());
    const dialog = await screen.findByRole('dialog');
    await user.click(
      await within(dialog).findByRole('radio', { name: /^Maceta azul/ })
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Colocar en el plano' })
    );
    tapAt({ x: 250, y: 50 });
    await user.click(
      screen.getByRole('button', { name: 'Confirmar trasplante' })
    );
    mockedGetLocationLayout.mockResolvedValue({
      layout: layoutOf({ seedbed: [seed(1)], pot: [seed(0)] }),
      etag: '"2"'
    });

    await user.click(
      screen.getByRole('button', { name: 'Dejarla en «Semillero»' })
    );

    await waitFor(() => expect(selectedCountText(1)).toBeInTheDocument());
    expect(sentIds()).toEqual([SEED_IDS[0]]);
  });

  it('keeps a dead seed in the source seedbed', async () => {
    mockedTransplant.mockResolvedValue([]);
    const user = await openSelection({
      seedbed: [seed(0), seed(1, { growthStatus: 'dead' }), seed(2)]
    });
    await selectHole(user);

    await transplantToPotUnplaced(user);

    await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
    expect(sentIds()).toEqual([SEED_IDS[0], SEED_IDS[2]]);
  });
});

describe('LocationLayoutPage - seeds of a hole after a transplant', () => {
  const apart = [
    seed(0, { position: { x: 20, y: 20 } }),
    seed(1, { position: { x: 70, y: 70 } })
  ];

  it('selects only the touched seed in a pot', async () => {
    const user = await openSelection({ seedbed: [], pot: apart });

    await user.click(cropButtons()[0]);

    expect(selectedCountText(1)).toBeInTheDocument();
  });

  it('selects the whole hole in another seedbed', async () => {
    const user = await openSelection({ seedbed: [], otherSeedbed: apart });

    await user.click(cropButtons()[0]);

    expect(selectedCountText(2)).toBeInTheDocument();
  });
});
