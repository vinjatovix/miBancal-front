import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchRemovePlantInstances } from '../../../../src/services/plantInstances.service';
import { CROP_END_REASONS } from '../../../../src/types/PlantInstance/PlantInstance';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  changeCardDay,
  chooseSelectTool,
  detailsCard,
  openGardenWithCrops,
  SAVED_SEEDS,
  saveSuccessfully,
  sentUpdates
} from '../../../test-utils/cropDetailsPage';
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

const { threeWeeksAgo, today } = SOWING_DAYS;
const [FIRST_SEED, SECOND_SEED] = SAVED_SEEDS;

async function openWithTouchedSeeds() {
  const page = await openGardenWithCrops(SAVED_SEEDS, {
    bedId: GARDEN_IDS.seedbed
  });
  await chooseSelectTool(page);
  fireEvent.click(namedButton(/^Golpe de|^Albahaca/));
  await changeCardDay(threeWeeksAgo);
  return page;
}

describe('LocationLayoutPage - hole actions with unapplied crop details', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('applies to both seeds before thinning one', async () => {
    const page = await openWithTouchedSeeds();
    expect(detailsCard()).toHaveTextContent('2 cultivos');

    await page.user.click(
      screen.getAllByRole('button', { name: 'Aclarar…' })[1]
    );
    const dialog = within(screen.getByRole('dialog'));
    await page.user.click(
      dialog.getByRole('radio', { name: 'Germinó, pero sobraba' })
    );
    await page.user.click(dialog.getByRole('button', { name: 'Aclarar' }));
    await saveSuccessfully(page);

    expect(sentUpdates().map(({ id, sownAt }) => [id, sownAt])).toEqual([
      [SECOND_SEED.id, threeWeeksAgo],
      [FIRST_SEED.id, threeWeeksAgo]
    ]);
    expect(batchRemovePlantInstances).toHaveBeenCalledExactlyOnceWith({
      items: [
        {
          id: SECOND_SEED.id,
          version: 2,
          reason: CROP_END_REASONS.thinned,
          endedAt: today
        }
      ]
    });
  });

  it('removes one seed by mistake and corrects only the other', async () => {
    const page = await openWithTouchedSeeds();

    await page.user.click(screen.getAllByRole('button', { name: /Borrar/ })[0]);
    expect(detailsCard()).toHaveTextContent('1 cultivo');
    await saveSuccessfully(page);

    expect(sentUpdates().map(({ id }) => id)).toEqual([SECOND_SEED.id]);
  });

  it('recovers the seed removed by mistake with its corrected day', async () => {
    const page = await openWithTouchedSeeds();
    await page.user.click(screen.getAllByRole('button', { name: /Borrar/ })[0]);

    await page.user.click(namedButton(/^Deshacer/));
    await saveSuccessfully(page);

    expect(sentUpdates().map(({ id, sownAt }) => [id, sownAt])).toEqual([
      [FIRST_SEED.id, threeWeeksAgo],
      [SECOND_SEED.id, threeWeeksAgo]
    ]);
    expect(batchRemovePlantInstances).not.toHaveBeenCalled();
  });
});
