import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';
import {
  cardDay,
  changeCardDay,
  detailsCard,
  loadedCardDay,
  openGardenWithCrops,
  queryDetailsCard,
  SAVED_CROPS,
  SAVED_PEPPER,
  SAVED_SEEDS,
  SAVED_TOMATO,
  selectCrops,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  ORIGIN_NAMES,
  originOption
} from '../../../test-utils/cropOriginField';
import {
  chooseBrush,
  dropPlantAt,
  endCatalogDrag,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  showUnplacedCrops,
  startCatalogDrag,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  markedCount,
  markUnplaced
} from '../../../test-utils/placeManyPage';
import {
  DAY_LABEL,
  freezeToday,
  SEEDS_LABEL,
  SOWING_DAYS
} from '../../../test-utils/sowingDayPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
});

vi.mock('../../../../src/services/beds.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

vi.mock('../../../../src/services/plants.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => {
    const mocks = await import('../../../test-utils/layoutServiceMocks');
    return {
      ...(await importOriginal<object>()),
      ...mocks.buildPlantInstancesServiceMock()
    };
  }
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const PRESSED = 'aria-pressed';
const PLACING_BASIL = 'Colocar Albahaca';
const HOLE_CARD = 'Golpe de semillas';
const FAVORITES = 'Mis favoritas';
const FREE_POINT = { x: 90, y: 220 };
const EMPTY_POINT = { x: 20, y: 240 };
const BOX = { from: { x: 10, y: 10 }, to: { x: 90, y: 90 } } as const;

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

async function chooseBasil(user: User): Promise<void> {
  await showCatalog(user);
  await user.click(namedButton('Sembrar Albahaca'));
}

async function searchBasil(user: User): Promise<void> {
  await user.type(screen.getByRole('searchbox'), 'Albahaca');
  await screen.findByRole('button', { name: 'Sembrar Albahaca' });
}

async function clearSelection(user: User): Promise<void> {
  await user.click(namedButton(/^Limpiar/));
}

const VIEWS = {
  tabs: 'tabs',
  placing: 'placing',
  details: 'details'
} as const;

type View = (typeof VIEWS)[keyof typeof VIEWS];

function visibleViews(): readonly View[] {
  const isShown: Readonly<Record<View, boolean>> = {
    tabs:
      screen.queryByRole('searchbox') !== null ||
      screen.queryByRole('tab', { name: /^Sin sitio/ }) !== null,
    placing: screen.queryByRole('group', { name: /^Colocar / }) !== null,
    details: queryDetailsCard() !== null
  };
  return Object.values(VIEWS).filter((view) => isShown[view]);
}

function originQuestions(): readonly HTMLElement[] {
  return screen.queryAllByRole('radiogroup', { name: /^¿De dónde viene/ });
}

beforeEach(() => {
  stubLayoutPage();
  freezeToday();
});

afterEach(() => {
  vi.useRealTimers();
  restoreLayoutPage();
});

describe('LocationLayoutPage - column while a plant is placed', () => {
  it('shows only the plant with its day and its origin', async () => {
    const { user } = await openInteractionPage();

    await chooseBasil(user);

    const placing = within(screen.getByRole('group', { name: PLACING_BASIL }));
    expect(placing.getByLabelText(DAY_LABEL)).toBeVisible();
    expect(originQuestions()).toHaveLength(1);
    expect(visibleViews()).toEqual([VIEWS.placing]);
    expect(placing.queryByLabelText(SEEDS_LABEL)).not.toBeInTheDocument();
  });

  it('adds the seeds per hole and the lot in a seedbed', async () => {
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([
      buildSeedLot({ plantId: 'plant-2' })
    ]);
    const { user } = await openInteractionPage({ bedId: GARDEN_IDS.seedbed });

    await chooseBasil(user);

    const placing = within(screen.getByRole('group', { name: PLACING_BASIL }));
    expect(placing.getByLabelText(SEEDS_LABEL)).toBeVisible();
    expect(
      await placing.findByRole('combobox', { name: 'Lote de semilla' })
    ).toBeVisible();
  });

  it('moves the focus to the title of the plant', async () => {
    const { user } = await openInteractionPage();

    await chooseBasil(user);

    expect(screen.getByRole('heading', { name: PLACING_BASIL })).toHaveFocus();
  });

  it('goes back to the same search to change the plant', async () => {
    const { user } = await openInteractionPage();
    await searchBasil(user);
    await user.click(namedButton('Sembrar Albahaca'));

    await user.click(namedButton('Cambiar planta'));

    expect(visibleViews()).toEqual([VIEWS.tabs]);
    expect(screen.getByRole('searchbox')).toHaveValue('Albahaca');
    expect(screen.getByRole('searchbox')).toHaveFocus();
    expect(namedButton('Sembrar Albahaca')).toBeVisible();
    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
  });

  it('keeps the chosen origin for the same plant but not for another', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);
    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
    await user.click(originOption(ORIGIN_NAMES.seed));

    await user.click(namedButton('Cambiar planta'));
    await user.click(namedButton('Sembrar Albahaca'));
    expect(originOption(ORIGIN_NAMES.seed)).toBeChecked();

    await user.click(namedButton('Cambiar planta'));
    await user.click(namedButton('Sembrar Pimiento'));
    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
  });

  it('leaves the focus where it is when a crop is placed', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);
    const day = screen.getByLabelText(DAY_LABEL);
    day.focus();

    tapAt(FREE_POINT);

    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
    expect(day).toHaveFocus();
  });
});

describe('LocationLayoutPage - column with crops of the plan selected', () => {
  it('shows only their data and then the catalog as it was', async () => {
    const page = await openGardenWithCrops();
    await showCatalog(page.user);

    await selectCrops(page, TOMATO_NAME);
    expect(visibleViews()).toEqual([VIEWS.details]);
    await loadedCardDay();
    expect(originQuestions()).toHaveLength(1);

    await clearSelection(page.user);
    expect(visibleViews()).toEqual([VIEWS.tabs]);
    expect(namedButton(FAVORITES)).toHaveAttribute(PRESSED, 'true');
    expect(namedButton('Sembrar Albahaca')).toBeVisible();
  });

  it('shows the hole and the data of its seeds', async () => {
    const { user } = await openGardenWithCrops([SAVED_TOMATO, ...SAVED_SEEDS]);

    await user.click(namedButton(/^Golpe de/));

    expect(screen.getByRole('region', { name: HOLE_CARD })).toBeVisible();
    expect(detailsCard()).toHaveTextContent('2 cultivos');
    expect(visibleViews()).toEqual([VIEWS.details]);
  });

  it('goes back to the open tab when they are deleted', async () => {
    const page = await openGardenWithCrops([SAVED_TOMATO, SAVED_PEPPER]);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await loadedCardDay();
    expect(detailsCard()).toHaveTextContent('2 cultivos');

    await page.user.keyboard('{Delete}');

    await waitFor(() => expect(visibleViews()).toEqual([VIEWS.tabs]));
  });

  it('waits for the end of a selection box', async () => {
    await openGardenWithCrops([SAVED_TOMATO, SAVED_PEPPER]);

    press(BOX.from);
    moveTo(BOX.to);
    expect(visibleViews()).toEqual([VIEWS.tabs]);

    release(BOX.to);
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');
    expect(visibleViews()).toEqual([VIEWS.details]);
  });

  it('keeps the card of a hole while a selection box is drawn', async () => {
    const { user } = await openGardenWithCrops([SAVED_PEPPER, ...SAVED_SEEDS]);
    await user.click(namedButton(/^Golpe de/));

    press(BOX.from);
    moveTo(BOX.to);

    expect(screen.getByRole('region', { name: HOLE_CARD })).toBeVisible();
    expect(detailsCard()).toHaveTextContent('2 cultivos');

    release(BOX.to);
    expect(
      screen.queryByRole('region', { name: HOLE_CARD })
    ).not.toBeInTheDocument();
    expect(detailsCard()).toHaveTextContent('1 cultivo');
  });

  it('gives the focus of its card to the open tab of the unplaced crops', async () => {
    const page = await openGardenWithCrops();
    await showUnplacedCrops(page.user);
    await selectCrops(page, TOMATO_NAME);
    (await loadedCardDay()).focus();

    tapAt(EMPTY_POINT);

    expect(visibleViews()).toEqual([VIEWS.tabs]);
    expect(screen.getByRole('tab', { name: 'Sin sitio 1' })).toHaveFocus();
  });

  it('gives way to the tabs with the brush and comes back', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);

    await chooseBrush(page.user);
    expect(visibleViews()).toEqual([VIEWS.tabs]);

    await page.user.click(namedButton(TOOL_NAMES.select));
    expect(visibleViews()).toEqual([VIEWS.details]);
  });
});

describe('LocationLayoutPage - column with a correction not applied', () => {
  async function openWithChangedDay(day: string) {
    const page = await openGardenWithCrops(SAVED_CROPS);
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay(day);
    return page;
  }

  it('applies it before a plant is dragged from the catalog', async () => {
    const { user } = await openWithChangedDay(SOWING_DAYS.threeWeeksAgo);

    await clearSelection(user);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
    expect(visibleViews()).toEqual([VIEWS.tabs]);

    await showCatalog(user);
    startCatalogDrag('Albahaca', 'plant-2');
    dropPlantAt(FREE_POINT, 'plant-2');
    endCatalogDrag('Albahaca');
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (2)');

    await user.click(namedButton(/^Deshacer/));
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
    expect(
      screen.queryByRole('button', { name: /^Albahaca en/ })
    ).not.toBeInTheDocument();
  });

  it('stays on a crop whose day is empty', async () => {
    const { user } = await openWithChangedDay('');

    await clearSelection(user);

    expect(visibleViews()).toEqual([VIEWS.details]);
    expect(cardDay()).toHaveFocus();
  });

  it('keeps it pending when an unplaced crop is marked afterwards', async () => {
    const page = await openWithChangedDay(SOWING_DAYS.threeWeeksAgo);
    await clearSelection(page.user);

    await markUnplaced(page, BED_NAMES.ground, 1);

    expect(markedCount()).toBe(1);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
  });
});
