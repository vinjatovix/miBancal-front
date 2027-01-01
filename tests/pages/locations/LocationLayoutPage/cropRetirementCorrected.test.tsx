import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchRemovePlantInstances } from '../../../../src/services/plantInstances.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  applyDetails,
  changeCardDay,
  correctDay,
  openGardenWithCrops,
  SAVED_TOMATO,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import { clearMark, markPlantedOn } from '../../../test-utils/cropSeedlingPage';
import {
  namedButton,
  restoreLayoutPage,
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
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const { threeWeeksAgo, today, yesterday, nextYear } = SOWING_DAYS;
const RETIRE = /^Retirar/;

async function openRetirement({ user }: GardenPage) {
  await user.click(namedButton(RETIRE));
  return within(screen.getByRole('dialog'));
}

describe('LocationLayoutPage - retiring corrected crops', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('takes the first day of the retirement from the corrected sowing', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await correctDay(page, threeWeeksAgo);

    const dialog = await openRetirement(page);

    expect(dialog.getByLabelText(/^Día/)).toHaveAttribute('min', threeWeeksAgo);
  });

  it('saves the correction before the retirement with its new version', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await correctDay(page, threeWeeksAgo);
    const dialog = await openRetirement(page);
    await page.user.click(
      dialog.getByRole('radio', { name: 'Cosechado (cultivo terminado)' })
    );
    await page.user.click(dialog.getByRole('button', { name: RETIRE }));

    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, sownAt: threeWeeksAgo }
    ]);
    expect(vi.mocked(batchRemovePlantInstances).mock.calls).toEqual([
      [
        {
          items: [
            {
              id: GARDEN_IDS.tomato,
              version: 2,
              reason: 'harvested',
              endedAt: today
            }
          ]
        }
      ]
    ]);
    expect(screen.queryByText(/Se ha descartado/)).not.toBeInTheDocument();
  });

  it('takes the first day of the retirement from the corrected planting', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay(threeWeeksAgo);
    await markPlantedOn(page, yesterday);
    await applyDetails(page);

    const dialog = await openRetirement(page);

    expect(dialog.getByLabelText(/^Día/)).toHaveAttribute('min', yesterday);
  });

  it('takes the first day from the sowing when the mark is removed', async () => {
    const page = await openGardenWithCrops([
      {
        ...SAVED_TOMATO,
        sownAt: threeWeeksAgo,
        boughtSeedling: { plantedAt: yesterday }
      }
    ]);
    await selectCrops(page, TOMATO_NAME);
    await clearMark(page);
    await applyDetails(page);

    const dialog = await openRetirement(page);

    expect(dialog.getByLabelText(/^Día/)).toHaveAttribute('min', threeWeeksAgo);
  });

  it('cannot retire a seedling that will be planted in the future', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await markPlantedOn(page, nextYear);
    await applyDetails(page);

    expect(
      screen.queryByRole('button', { name: RETIRE })
    ).not.toBeInTheDocument();
  });

  it('cannot retire a crop whose corrected sowing is in the future', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    expect(namedButton(RETIRE)).toBeEnabled();

    await correctDay(page, nextYear);

    expect(
      screen.queryByRole('button', { name: RETIRE })
    ).not.toBeInTheDocument();
  });
});
