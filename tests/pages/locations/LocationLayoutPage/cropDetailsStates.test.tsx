import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchUpdatePlantInstances,
  getAllPlantInstancesByBeds,
  type PlantInstanceListResult
} from '../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import {
  cardDay,
  correctDay,
  detailsCard,
  loadedCardDay,
  openGardenWithCrops,
  SAVED_NOTICE,
  SAVED_TOMATO,
  saveChanges,
  selectCrops,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { freezeToday, SOWING_DAYS } from '../../../test-utils/sowingDayPage';
import {
  expectEditable,
  expectReadOnly
} from '../../../test-utils/cropFieldLocks';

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

const LOAD_FAILURE = 'No se han podido cargar los datos del cultivo.';

describe('LocationLayoutPage - states of the crop details', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('explains a failed load, keeps the selection and loads again on retry', async () => {
    const page = await openGardenWithCrops();
    vi.mocked(getAllPlantInstancesByBeds).mockRejectedValueOnce(
      new ApiError('Server error', 500)
    );
    await selectCrops(page, TOMATO_NAME);

    expect(await screen.findByText(LOAD_FAILURE)).toBeVisible();
    expect(detailsCard()).toHaveTextContent('1 cultivo');
    expect(screen.queryByLabelText('Día de siembra')).not.toBeInTheDocument();

    await page.user.click(
      within(detailsCard()).getByRole('button', { name: 'Reintentar' })
    );

    expect(await loadedCardDay()).toHaveValue(SAVED_TOMATO.sownAt);
    expect(screen.queryByText(LOAD_FAILURE)).not.toBeInTheDocument();
  });

  it('links to the home page when the crop data is forbidden', async () => {
    const page = await openGardenWithCrops();
    vi.mocked(getAllPlantInstancesByBeds).mockRejectedValueOnce(
      new ApiError('Forbidden', 403)
    );
    await selectCrops(page, TOMATO_NAME);
    await screen.findByText(LOAD_FAILURE);

    const card = within(detailsCard());
    expect(card.getByRole('link')).toHaveAttribute('href', '/');
    expect(
      card.queryByRole('button', { name: 'Reintentar' })
    ).not.toBeInTheDocument();
  });

  it('locks the day with its reason until the plan is saved', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await correctDay(page, SOWING_DAYS.threeWeeksAgo);
    let finishSaving = (): void => undefined;
    vi.mocked(batchUpdatePlantInstances).mockReturnValueOnce(
      new Promise<PlantInstanceListResult>((resolve) => {
        finishSaving = () => resolve({ data: [] });
      })
    );

    await saveChanges(page);

    expectReadOnly(cardDay());
    expect(cardDay()).toHaveAccessibleDescription(
      'Espera a que se guarde el plano'
    );

    finishSaving();
    await screen.findByText(SAVED_NOTICE);
    expectEditable(await loadedCardDay());
  });
});
