import { onlineManager } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchUpdatePlantInstances } from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  lostNotices,
  reloadWithTomatoChange,
  VERSION_ELSEWHERE
} from '../../../test-utils/changedElsewherePage';
import {
  answerQuestion,
  ANSWERS,
  applyDetails,
  openGardenWithCrops,
  SAVED_NOTICE,
  SAVED_TOMATO,
  saveChanges,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  changePlantedDay,
  clickMark,
  estimatedBox,
  markBox,
  markPlantedOn,
  plantedField
} from '../../../test-utils/cropSeedlingPage';
import {
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage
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

const { threeWeeksAgo, yesterday, today } = SOWING_DAYS;
const LOT = buildSeedLot({ id: seedLotId(1) });
const OTHER_LOT = buildSeedLot({ id: seedLotId(2) });
const TOMATO_WITH_LOT = { ...SAVED_TOMATO, seedLotId: LOT.id };
const SEEDLING = {
  ...SAVED_TOMATO,
  sownAt: threeWeeksAgo,
  boughtSeedling: { plantedAt: yesterday }
};
const SEEDLING_LOST = `${TOMATO_NAME}: Plantón de vivero`;
const MARK_AND_LOT_LOST = `${SEEDLING_LOST}; ${TOMATO_NAME}: Lote de semillas`;

async function openTomato(
  tomato: typeof SAVED_TOMATO = SEEDLING
): Promise<GardenPage> {
  const page = await openGardenWithCrops([tomato]);
  await selectCrops(page, TOMATO_NAME);
  await waitFor(() => expect(markBox()).toBeEnabled());
  return page;
}

describe('LocationLayoutPage - unapplied data of a bought seedling', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([LOT, OTHER_LOT]);
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each<[string, (page: GardenPage) => Promise<void>, object | null]>([
    ['the mark', clickMark, null],
    [
      'the planting day',
      async () => changePlantedDay(today),
      { plantedAt: today }
    ],
    [
      'the estimated date',
      ({ user }) => user.click(estimatedBox()),
      { sownAtEstimated: true }
    ]
  ])('asks before saving with a change in %s', async (_, change, sent) => {
    const page = await openTomato();
    await change(page);

    await saveChanges(page);
    expect(sentUpdates()).toEqual([]);
    await answerQuestion(page, ANSWERS.apply);

    await screen.findByText(SAVED_NOTICE);
    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, boughtSeedling: sent }
    ]);
  });

  it('forgets the seedling data when it is discarded', async () => {
    const page = await openTomato();
    changePlantedDay(today);
    await page.user.click(estimatedBox());

    await saveChanges(page);
    await answerQuestion(page, ANSWERS.discard);

    expect(plantedField()).toHaveValue(yesterday);
    expect(estimatedBox()).not.toBeChecked();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('discards the mark and the lot together when the lot changed elsewhere', async () => {
    const page = await openTomato(TOMATO_WITH_LOT);
    await markPlantedOn(page, today);
    await reloadWithTomatoChange(page, { seedLotId: OTHER_LOT.id });
    expect(lostNotices()).toEqual([]);

    await applyDetails(page);

    expect(lostNotices()).toEqual([MARK_AND_LOT_LOST]);
    expect(markBox()).not.toBeChecked();
    expect(savePlantingButton()).toBeDisabled();
    expect(namedButton(/^Deshacer/)).toBeDisabled();
  });

  it('loses an applied mark and its lot when the lot changes elsewhere', async () => {
    const page = await openTomato(TOMATO_WITH_LOT);
    await markPlantedOn(page, today);
    await applyDetails(page);

    await reloadWithTomatoChange(page, { seedLotId: OTHER_LOT.id });

    await waitFor(() => expect(lostNotices()).toEqual([MARK_AND_LOT_LOST]));
    expect(markBox()).not.toBeChecked();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('discards the estimated date when the planting day changed elsewhere', async () => {
    const page = await openTomato();
    await page.user.click(estimatedBox());
    await reloadWithTomatoChange(page, {
      boughtSeedling: { plantedAt: today }
    });

    await applyDetails(page);

    expect(lostNotices()).toEqual([SEEDLING_LOST]);
    expect(plantedField()).toHaveValue(today);
    expect(estimatedBox()).not.toBeChecked();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('applies the seedling data when only other data changed', async () => {
    const page = await openTomato();
    changePlantedDay(today);
    await reloadWithTomatoChange(page, {});

    await applyDetails(page);
    await saveSuccessfully(page);

    expect(lostNotices()).toEqual([]);
    expect(sentUpdates()).toEqual([
      {
        id: GARDEN_IDS.tomato,
        version: VERSION_ELSEWHERE,
        boughtSeedling: { plantedAt: today }
      }
    ]);
  });

  it('does not take its own saved mark for a change elsewhere', async () => {
    const page = await openTomato(TOMATO_WITH_LOT);
    await markPlantedOn(page, today);
    await applyDetails(page);
    const save = vi.mocked(batchUpdatePlantInstances).getMockImplementation();
    if (!save) throw new Error('The garden is not served');
    vi.mocked(batchUpdatePlantInstances).mockImplementationOnce(
      async (request) => {
        const saved = await save(request);
        onlineManager.setOnline(false);
        return saved;
      }
    );
    await saveSuccessfully(page);
    vi.mocked(batchUpdatePlantInstances).mockClear();
    await waitFor(() => expect(markBox()).toBeEnabled());
    expect(markBox()).toBeChecked();
    expect(plantedField()).toHaveValue(today);

    await page.user.click(estimatedBox());
    await reloadWithTomatoChange(page, {});
    await applyDetails(page);
    await saveSuccessfully(page);

    expect(lostNotices()).toEqual([]);
    expect(sentUpdates()).toEqual([
      {
        id: GARDEN_IDS.tomato,
        version: VERSION_ELSEWHERE,
        boughtSeedling: { sownAtEstimated: true }
      }
    ]);
  });
});
