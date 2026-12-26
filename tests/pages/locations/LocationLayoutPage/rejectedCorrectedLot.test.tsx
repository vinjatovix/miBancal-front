import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  applyDetails,
  openGardenWithCrops,
  saveChanges,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  changeCardField,
  FIELD_LABELS,
  TOMATO_WITH_TEXTS
} from '../../../test-utils/cropTextsPage';
import {
  namedButton,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { freezeToday } from '../../../test-utils/sowingDayPage';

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

const REJECTED = buildSeedLot({ id: seedLotId(1), variety: 'Rosa' });
const VALID = buildSeedLot({ id: seedLotId(2), variety: 'Marmande' });
const RETIRE = /^Retirar/;

async function retire({ user }: GardenPage): Promise<void> {
  await user.click(namedButton(RETIRE));
  const dialog = within(screen.getByRole('dialog'));
  await user.click(
    dialog.getByRole('radio', { name: 'Cosechado (cultivo terminado)' })
  );
  await user.click(dialog.getByRole('button', { name: RETIRE }));
}

const stay = async (): Promise<void> => undefined;

describe('LocationLayoutPage - rejected seed lot of a corrected crop', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([REJECTED, VALID]);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each([
    ['a crop that stays', stay, 0],
    ['a retired crop', retire, 1]
  ])(
    'asks for another lot for %s and saves it',
    async (_, prepare, removals) => {
      const page = await openGardenWithCrops([TOMATO_WITH_TEXTS]);
      await selectCrops(page, TOMATO_NAME);
      await changeCardField(FIELD_LABELS.lot, REJECTED.id);
      await applyDetails(page);
      await prepare(page);
      vi.mocked(batchUpdatePlantInstances).mockRejectedValueOnce(
        new ApiError('Validation failed', 400, {
          'items.0.seedLotId': 'is not available'
        })
      );
      await saveChanges(page);

      const dialog = within(await screen.findByRole('dialog'));
      const field = dialog.getByLabelText(TOMATO_NAME);
      await waitFor(() =>
        expect(dialog.getByRole('option', { name: /^Marmande/ })).toBeEnabled()
      );
      await page.user.selectOptions(field, VALID.id);
      await page.user.click(dialog.getByRole('button', { name: 'Aplicar' }));
      vi.mocked(batchUpdatePlantInstances).mockClear();
      await saveSuccessfully(page);

      expect(sentUpdates()).toEqual([
        { id: GARDEN_IDS.tomato, version: 1, seedLotId: VALID.id }
      ]);
      expect(batchRemovePlantInstances).toHaveBeenCalledTimes(removals);
    }
  );
});
