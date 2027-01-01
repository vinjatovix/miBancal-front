import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CROP_DETAILS_STATUSES } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { CropOriginControl } from '../../../../../src/components/beds/layout/CropOriginFields/CropOriginFields';
import CropDetailsCardContainer from '../../../../../src/pages/locations/LocationLayoutPage/components/CropDetailsCardContainer';
import type { DetailedCrop } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import { getEveryCultivationLogPage } from '../../../../../src/services/cultivationLog.service';
import { batchUpdatePlantInstances } from '../../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../../src/services/seedLots.service';
import type { CropArrival } from '../../../../../src/types/PlantInstance/PlantInstance';
import { VALID_TEST_TOKEN } from '../../../../fixtures/auth/authFixtures';
import { buildSeedlingPlantingEntry } from '../../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../../../fixtures/cultivationLog/buildCultivationLogPage';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildSavedSeedling } from '../../../../fixtures/plantInstances/buildSelectedSeedlings';
import {
  buildFieldControl,
  buildOriginControl
} from '../../../../test-utils/cropDetailsCardProps';
import {
  ORIGIN_NAMES,
  ORIGIN_TEXTS,
  originOption,
  originQuestion,
  queryOriginQuestion
} from '../../../../test-utils/cropOriginField';
import { flushBatchedReads } from '../../../../test-utils/flushBatchedReads';
import {
  confirmPlantingButton,
  PLANTING_BLOCKED_BY_CHANGES,
  queryConfirmPlantingButton
} from '../../../../test-utils/plantingConfirmationPage';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn()
}));

vi.mock('../../../../../src/services/cultivationLog.service', async () => {
  const mocks = await import('../../../../test-utils/layoutServiceMocks');
  return mocks.buildCultivationLogServiceMock();
});

vi.mock(
  '../../../../../src/services/plantInstances.service',
  async (importOriginal) => {
    const mocks = await import('../../../../test-utils/layoutServiceMocks');
    return {
      ...(await importOriginal<object>()),
      ...mocks.buildPlantInstancesServiceMock()
    };
  }
);

const LOADED_CROP = {
  crop: buildCropPlacementItem({ id: 'loaded', plantId: 'plant-1' }),
  details: buildCropDetails()
};

function receivedCrop(id: string, arrival: CropArrival): DetailedCrop {
  return {
    crop: buildCropPlacementItem({ id, plantId: 'plant-1' }),
    details: buildCropDetails({ arrival })
  };
}

const RECEIVED = receivedCrop('received', {
  arrivedAt: '2026-05-12',
  sownAtEstimated: true
});
const RECEIVED_LATER = receivedCrop('received-later', {
  arrivedAt: '2026-05-20'
});

const SEEDLING = buildSavedSeedling({ id: 'seedling' });

const idsOf = (crops: readonly DetailedCrop[]) =>
  crops.map(({ crop }) => crop.id);

function renderCard(
  cropIds: readonly string[],
  crops: readonly DetailedCrop[] = [LOADED_CROP],
  origin: Partial<CropOriginControl> = {},
  hasUnsavedChanges = false
): void {
  const isLoading = cropIds.length > crops.length;
  const field = buildFieldControl();
  renderWithProviders(
    <CropDetailsCardContainer
      details={{
        cropIds: new Set(cropIds),
        crops,
        status: isLoading
          ? CROP_DETAILS_STATUSES.loading
          : CROP_DETAILS_STATUSES.ready,
        error: null,
        retry: vi.fn()
      }}
      form={{
        sowingDay: field,
        origin: buildOriginControl(origin),
        seedLot: field,
        variety: field,
        notes: field,
        today: '2026-12-25',
        hasUnapplied: false,
        correctedCropIds: new Set(),
        apply: vi.fn(),
        discard: vi.fn()
      }}
      planLock={undefined}
      hasUnsavedChanges={hasUnsavedChanges}
      nameOfBed={(id) => id}
      onUndo={vi.fn()}
    />,
    { initialToken: VALID_TEST_TOKEN }
  );
}

describe('CropDetailsCardContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([]);
    vi.mocked(getEveryCultivationLogPage).mockResolvedValue([
      buildCultivationLogPage([])
    ]);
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

  it('offers the lots of a seed and a crop with another origin', async () => {
    const seed = {
      crop: buildCropPlacementItem({ id: 'seed', plantId: 'plant-1' }),
      details: buildCropDetails({ sownHere: true })
    };
    const crops = [LOADED_CROP, seed];
    renderCard(idsOf(crops), crops, { value: null });

    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Lote de semillas' })
      ).toBeEnabled()
    );
    expect(getAllSeedLotsByPlant).toHaveBeenCalledOnce();
  });

  it('does not read any lots until every crop is loaded', async () => {
    renderCard(['loaded', 'pending']);
    await flushBatchedReads();

    expect(
      screen.getByRole('region', { name: 'Datos del cultivo' })
    ).toHaveTextContent('2 cultivos');
    expect(getAllSeedLotsByPlant).not.toHaveBeenCalled();
  });

  it('tells when a received crop arrived and leaves out what it cannot have', async () => {
    renderCard(['received'], [RECEIVED]);
    await flushBatchedReads();

    expect(screen.getByText('Llegó el 12 de mayo de 2026')).toBeVisible();
    expect(screen.getByText('La fecha de siembra es estimada')).toBeVisible();
    expect(queryOriginQuestion()).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Lote de semillas')).not.toBeInTheDocument();
    expect(getAllSeedLotsByPlant).not.toHaveBeenCalled();
  });

  it('tells that the received crops have several arrivals', async () => {
    const crops = [RECEIVED, RECEIVED_LATER];
    renderCard(idsOf(crops), crops);
    await flushBatchedReads();

    expect(screen.getByText('Día de llegada: varios valores')).toBeVisible();
    expect(
      screen.getByText('Fecha de siembra estimada: varios valores')
    ).toBeVisible();
    expect(screen.queryByLabelText('Lote de semillas')).not.toBeInTheDocument();
    expect(getAllSeedLotsByPlant).not.toHaveBeenCalled();
  });

  it('blocks the seed lot and the seedling among received and own crops', async () => {
    const crops = [LOADED_CROP, RECEIVED];
    renderCard(idsOf(crops), crops);
    await flushBatchedReads();

    const lot = screen.getByRole('combobox', { name: 'Lote de semillas' });
    expect(lot).toBeDisabled();
    expect(lot).toHaveAccessibleDescription(
      'Un cultivo recibido no lleva lote de semillas'
    );
    expect(originOption(ORIGIN_NAMES.boughtSeedling)).toBeDisabled();
    expect(originQuestion()).toHaveAccessibleDescription(
      ORIGIN_TEXTS.blockedArrival
    );
    expect(getAllSeedLotsByPlant).not.toHaveBeenCalled();
  });

  it('keeps the fields in place until every crop is loaded', async () => {
    renderCard(['received', 'pending'], [RECEIVED]);
    await flushBatchedReads();

    expect(
      screen.getByRole('combobox', { name: 'Lote de semillas' })
    ).toBeDisabled();
  });

  it('says nothing about arrivals for own crops', async () => {
    renderCard(['loaded']);
    await flushBatchedReads();

    expect(screen.queryByText(/llegó|llegada/i)).not.toBeInTheDocument();
  });

  it('moves the focus to the title once the seedling is noted', async () => {
    vi.mocked(getEveryCultivationLogPage)
      .mockResolvedValueOnce([buildCultivationLogPage([])])
      .mockResolvedValue([
        buildCultivationLogPage([
          buildSeedlingPlantingEntry({ plantInstanceIds: ['seedling'] })
        ])
      ]);
    const user = userEvent.setup();
    renderCard(['seedling'], [SEEDLING]);
    (await confirmPlantingButton()).focus();

    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(queryConfirmPlantingButton()).not.toBeInTheDocument()
    );
    expect(batchUpdatePlantInstances).toHaveBeenCalledOnce();
    expect(
      screen.getByRole('heading', { name: 'Datos del cultivo' })
    ).toHaveFocus();
  });

  it('blocks the confirmation while the plan has unsaved changes', async () => {
    renderCard(['seedling'], [SEEDLING], {}, true);

    expect(await confirmPlantingButton()).toHaveAccessibleDescription(
      expect.stringContaining(PLANTING_BLOCKED_BY_CHANGES)
    );
  });
});
