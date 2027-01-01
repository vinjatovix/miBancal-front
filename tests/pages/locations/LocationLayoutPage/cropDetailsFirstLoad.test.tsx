import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { getAllPlantInstancesByBeds } from '../../../../src/services/plantInstances.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildInteractionGarden,
  GARDEN_IDS
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildCursorPreviewPlant } from '../../../fixtures/plants/buildCursorPreviewPlant';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  queryDetailsCard,
  SAVED_CROPS
} from '../../../test-utils/cropDetailsPage';
import {
  goToMode,
  namedButton,
  restoreLayoutPage,
  showUnplacedCrops,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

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

describe('LocationLayoutPage - crop details during the first load', () => {
  beforeEach(stubLayoutPage);
  afterEach(restoreLayoutPage);

  it('shows no card for an unplaced crop selected before the plants load', async () => {
    let finishLoading = (): void => undefined;
    vi.mocked(getPlantsByIds).mockImplementationOnce(
      (ids) =>
        new Promise((resolve) => {
          finishLoading = () =>
            resolve(
              new Map(ids.map((id) => [id, buildCursorPreviewPlant(id)]))
            );
        })
    );
    vi.mocked(getLocationLayout).mockResolvedValue({
      layout: buildInteractionGarden(),
      etag: '"garden"'
    });
    vi.mocked(getAllPlantInstancesByBeds).mockResolvedValue({
      data: [...SAVED_CROPS]
    });
    renderWithProviders(<LocationLayoutPage />, {
      path: '/locations/:id/layout',
      route: `/locations/loc-1/layout?bed=${GARDEN_IDS.ground}`,
      initialToken: VALID_TEST_TOKEN
    });
    const user = userEvent.setup();
    await goToMode(user, MODE_NAMES.plants);
    await screen.findByRole('tab', { name: 'Sin sitio 1' });
    await showUnplacedCrops(user);

    await user.click(
      await screen.findByRole('button', { name: 'Seleccionar plant-2' })
    );
    await user.click(namedButton(TOOL_NAMES.select));
    expect(namedButton('Seleccionar plant-2')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(queryDetailsCard()).not.toBeInTheDocument();

    finishLoading();
    await waitFor(() =>
      expect(namedButton('Seleccionar Albahaca')).toHaveAttribute(
        'aria-pressed',
        'false'
      )
    );
    expect(queryDetailsCard()).not.toBeInTheDocument();
  });
});
