import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchPlacePlantInstances,
  batchUpdatePlantInstances
} from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  applyDetails,
  chooseSelectTool,
  clickCrops,
  correctDay,
  detailsCard,
  discardChanges,
  type GardenPage,
  loadedCardDay,
  openGardenWithCrops,
  SAVED_PEPPER,
  SAVED_TOMATO,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  chooseOrigin,
  expectSeveralOrigins,
  ORIGIN_NAMES,
  ORIGIN_TEXTS,
  originOption,
  queryOriginQuestion
} from '../../../test-utils/cropOriginField';
import {
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { freezeToday, SOWING_DAYS } from '../../../test-utils/sowingDayPage';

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

vi.mock('../../../../src/services/cultivationLog.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildCultivationLogServiceMock();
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
  getAllSeedLotsByPlant: vi.fn(),
  getSeedLot: vi.fn()
}));

const { yesterday, nextYear } = SOWING_DAYS;
const LEAVES_LOG = ORIGIN_TEXTS.leavesLog;
const PEPPER_NAME = 'Pimiento';
const CONFIRMED_TOMATO = { ...SAVED_TOMATO, sownHere: true } as const;

async function openSelected(
  crops: Parameters<typeof openGardenWithCrops>[0],
  ...names: readonly string[]
): Promise<GardenPage> {
  const page = await openGardenWithCrops(crops);
  await selectCrops(page, ...names);
  await loadedCardDay();
  return page;
}

async function applyOrigin(
  page: GardenPage,
  name: Parameters<typeof chooseOrigin>[1]
): Promise<void> {
  await chooseOrigin(page.user, name);
  await applyDetails(page);
}

const undo = ({ user }: GardenPage) => user.click(namedButton(/^Deshacer/));

const statusField = () => screen.getByRole('combobox', { name: /estado/i });

describe('LocationLayoutPage - origin of the selected crops', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('confirms the sowing of two crops in one save', async () => {
    const page = await openSelected(
      [SAVED_TOMATO, SAVED_PEPPER],
      TOMATO_NAME,
      PEPPER_NAME
    );
    await applyOrigin(page, ORIGIN_NAMES.seed);

    await saveSuccessfully(page);

    expect(vi.mocked(batchUpdatePlantInstances)).toHaveBeenCalledOnce();
    expect(sentUpdates()).toHaveLength(2);
    expect(sentUpdates()).toEqual(
      expect.arrayContaining([
        { id: GARDEN_IDS.tomato, version: 1, sownHere: true },
        { id: GARDEN_IDS.pepper, version: 1, sownHere: true }
      ])
    );
  });

  it('has nothing to save when the origin is undone', async () => {
    const page = await openSelected([SAVED_TOMATO], TOMATO_NAME);
    await applyOrigin(page, ORIGIN_NAMES.seed);
    expect(savePlantingButton()).toBeEnabled();

    await undo(page);

    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
    expect(savePlantingButton()).toBeDisabled();
    expect(sentUpdates()).toEqual([]);
  });

  it('warns that the sowing leaves the log and removes the confirmation', async () => {
    const page = await openSelected([CONFIRMED_TOMATO], TOMATO_NAME);
    expect(detailsCard()).not.toHaveTextContent(LEAVES_LOG);
    await chooseOrigin(page.user, ORIGIN_NAMES.other);
    expect(within(detailsCard()).getByText(LEAVES_LOG)).toBeVisible();
    await applyDetails(page);

    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, sownHere: false }
    ]);
  });

  it('does not ask for the origin of a received crop', async () => {
    await openSelected(
      [{ ...SAVED_TOMATO, arrival: { arrivedAt: yesterday } }],
      TOMATO_NAME
    );

    expect(queryOriginQuestion()).not.toBeInTheDocument();
  });

  it('keeps another origin after correcting an applied future day', async () => {
    const page = await openSelected([CONFIRMED_TOMATO], TOMATO_NAME);
    await correctDay(page, nextYear);
    await correctDay(page, yesterday);
    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();

    await undo(page);
    await undo(page);

    expect(originOption(ORIGIN_NAMES.seed)).toBeChecked();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('goes back to several values when the changes are discarded', async () => {
    const page = await openSelected(
      [
        CONFIRMED_TOMATO,
        { ...SAVED_PEPPER, boughtSeedling: { plantedAt: yesterday } }
      ],
      TOMATO_NAME,
      PEPPER_NAME
    );
    expectSeveralOrigins();
    await chooseOrigin(page.user, ORIGIN_NAMES.other);

    await discardChanges(page);

    await waitFor(expectSeveralOrigins);
    expect(sentUpdates()).toEqual([]);
  });

  it('keeps the status written by hand when the seed is undone', async () => {
    const page = await openGardenWithCrops([]);
    await showCatalog(page.user);
    await page.user.click(namedButton('Sembrar Albahaca'));
    tapAt({ x: 50, y: 100 });
    await chooseSelectTool(page);
    clickCrops('Albahaca');
    fireEvent.change(statusField(), { target: { value: 'seeded' } });
    await applyOrigin(page, ORIGIN_NAMES.seed);

    await undo(page);

    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
    expect(statusField()).toHaveValue('seeded');
    await saveSuccessfully(page);
    const [[{ items }]] = vi.mocked(batchPlacePlantInstances).mock.calls;
    expect(items).toMatchObject([{ growthStatus: 'seeded' }]);
    expect(items[0]).not.toHaveProperty('sownHere');
  });
});
