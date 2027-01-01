import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getEveryCultivationLogPage } from '../../../../src/services/cultivationLog.service';
import { getAllPlantInstancesByBeds } from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  chooseSelectTool,
  clickCrops,
  cropNode,
  detailsCard,
  loadedCardDay,
  openGardenWithCrops,
  SAVED_BASIL,
  SAVED_TOMATO,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  FIELD_LABELS,
  loadedCardField
} from '../../../test-utils/cropTextsPage';
import { flushBatchedReads } from '../../../test-utils/flushBatchedReads';
import {
  moveTo,
  press,
  release,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { BED_NAMES, markUnplaced } from '../../../test-utils/placeManyPage';
import { confirmPlantingButton } from '../../../test-utils/plantingConfirmationPage';
import { SOWING_DAYS } from '../../../test-utils/sowingDayPage';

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

vi.mock('../../../../src/services/cultivationLog.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildCultivationLogServiceMock();
});

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const mockedGetCrops = vi.mocked(getAllPlantInstancesByBeds);
const CROPS_IN_BED = 20;
const TOMATOES = Array.from({ length: CROPS_IN_BED }, (_, index) => ({
  ...SAVED_TOMATO,
  id: `44444444-4444-4444-8444-4444444446${index + 10}`,
  position: { x: 10 + (index % 5) * 20, y: 20 + Math.floor(index / 5) * 50 }
}));

const SEEDLINGS = TOMATOES.map((tomato) => ({
  ...tomato,
  boughtSeedling: { plantedAt: SOWING_DAYS.yesterday }
}));
const OTHER_PEPPER = {
  ...SAVED_TOMATO,
  plantId: 'plant-3',
  position: { x: 110, y: 230 }
};

async function selectEveryTomato(page: GardenPage): Promise<void> {
  await chooseSelectTool(page);
  press({ x: 1, y: 1 });
  moveTo({ x: 105, y: 200 });
  release({ x: 105, y: 200 });
  await loadedCardDay();
}

describe('LocationLayoutPage - requests of the crop details', () => {
  beforeEach(stubLayoutPage);
  afterEach(restoreLayoutPage);

  it('reads nothing when opening the plan nor when marking crops with the brush', async () => {
    const page = await openGardenWithCrops([SAVED_TOMATO, SAVED_BASIL]);
    await markUnplaced(page, BED_NAMES.ground, 1);
    await flushBatchedReads();

    expect(mockedGetCrops).not.toHaveBeenCalled();
  });

  it('reads the bed once for 20 crops and nothing when selecting again', async () => {
    const page = await openGardenWithCrops([...TOMATOES, OTHER_PEPPER]);
    await selectEveryTomato(page);

    expect(detailsCard()).toHaveTextContent(`${CROPS_IN_BED} cultivos`);
    expect(cropNode('Pimiento')).toBeVisible();
    expect(mockedGetCrops.mock.calls).toEqual([[[GARDEN_IDS.ground]]]);

    await page.user.keyboard('{Escape}');
    clickCrops('Pimiento');
    await loadedCardDay();
    await flushBatchedReads();

    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
    expect(getEveryCultivationLogPage).not.toHaveBeenCalled();
  });

  it('reads the log once for 20 seedlings and nothing when selecting them again', async () => {
    const page = await openGardenWithCrops([...SEEDLINGS, OTHER_PEPPER]);
    await flushBatchedReads();
    expect(getEveryCultivationLogPage).not.toHaveBeenCalled();

    await selectEveryTomato(page);
    expect(await confirmPlantingButton()).toHaveAccessibleDescription(
      expect.stringContaining(`${CROPS_IN_BED} plantones`)
    );
    await page.user.keyboard('{Escape}');
    await selectEveryTomato(page);
    await confirmPlantingButton();
    await flushBatchedReads();

    expect(getEveryCultivationLogPage).toHaveBeenCalledTimes(1);
  });

  it('reads the lots of the plant once for all its selected crops', async () => {
    const page = await openGardenWithCrops([TOMATOES[0], TOMATOES[1]]);
    await chooseSelectTool(page);
    const [first, second] = screen.getAllByRole('button', { name: /^Tomate/ });
    fireEvent.click(first);
    fireEvent.click(second, { shiftKey: true });
    expect(await loadedCardField(FIELD_LABELS.lot)).toHaveDisplayValue(
      'Sin lote'
    );
    fireEvent.click(second);
    await loadedCardField(FIELD_LABELS.lot);
    await flushBatchedReads();

    expect(
      vi.mocked(getAllSeedLotsByPlant).mock.calls.map(([plantId]) => plantId)
    ).toEqual(['plant-1']);
  });
});
