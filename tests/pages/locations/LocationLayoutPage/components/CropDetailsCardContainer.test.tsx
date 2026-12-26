import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CROP_DETAILS_STATUSES } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import CropDetailsCardContainer from '../../../../../src/pages/locations/LocationLayoutPage/components/CropDetailsCardContainer';
import { getAllSeedLotsByPlant } from '../../../../../src/services/seedLots.service';
import { VALID_TEST_TOKEN } from '../../../../fixtures/auth/authFixtures';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import {
  buildFieldControl,
  buildSeedlingControl
} from '../../../../test-utils/cropDetailsCardProps';
import { flushBatchedReads } from '../../../../test-utils/flushBatchedReads';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn()
}));

const LOADED_CROP = {
  crop: buildCropPlacementItem({ id: 'loaded', plantId: 'plant-1' }),
  details: buildCropDetails()
};

function renderCard(cropIds: readonly string[]): void {
  const isLoading = cropIds.length > 1;
  const field = buildFieldControl();
  renderWithProviders(
    <CropDetailsCardContainer
      details={{
        cropIds: new Set(cropIds),
        crops: [LOADED_CROP],
        status: isLoading
          ? CROP_DETAILS_STATUSES.loading
          : CROP_DETAILS_STATUSES.ready,
        error: null,
        retry: vi.fn()
      }}
      form={{
        sowingDay: field,
        seedling: buildSeedlingControl(),
        seedLot: field,
        variety: field,
        notes: field,
        today: '2026-12-25',
        hasUnapplied: false,
        apply: vi.fn(),
        discard: vi.fn()
      }}
      isSaving={false}
    />,
    { initialToken: VALID_TEST_TOKEN }
  );
}

describe('CropDetailsCardContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([]);
  });

  it('reads the lots of the plant when every crop is loaded', async () => {
    renderCard(['loaded']);

    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Lote de semillas' })
      ).toBeEnabled()
    );
    expect(
      vi.mocked(getAllSeedLotsByPlant).mock.calls.map(([plantId]) => plantId)
    ).toEqual(['plant-1']);
  });

  it('does not read any lots until every crop is loaded', async () => {
    renderCard(['loaded', 'pending']);
    await flushBatchedReads();

    expect(
      screen.getByRole('region', { name: 'Datos del cultivo' })
    ).toHaveTextContent('2 cultivos');
    expect(getAllSeedLotsByPlant).not.toHaveBeenCalled();
  });
});
