import { CROP_DETAILS_STATUSES } from '../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { DetailedCrop } from '../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import type { SelectedCropDetails } from '../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/selectedCropDetails';
import { buildCropDetails } from './buildCropDetails';
import { buildCropPlacementItem } from './buildPlantInstance';

interface SavedSeedlingOptions {
  readonly id: string;
  readonly bedId?: string;
  readonly plantedAt?: string;
  readonly saved?: Partial<NonNullable<DetailedCrop['saved']>>;
}

export function buildSavedSeedling({
  id,
  bedId = 'bed-a',
  plantedAt = '2026-05-10',
  saved
}: SavedSeedlingOptions): DetailedCrop {
  const details = buildCropDetails({
    sownAt: '2026-04-01',
    boughtSeedling: {
      plantedAt,
      sownAtEstimated: true,
      nursery: 'Vivero del barrio'
    },
    ...saved
  });
  return {
    crop: buildCropPlacementItem({ id, bedId }),
    details,
    saved: details
  };
}

export function buildSelectedCropDetails(
  crops: readonly DetailedCrop[],
  overrides: Partial<SelectedCropDetails> = {}
): SelectedCropDetails {
  return {
    cropIds: new Set(crops.map(({ crop }) => crop.id)),
    crops,
    status: CROP_DETAILS_STATUSES.ready,
    error: null,
    retry: () => undefined,
    ...overrides
  };
}
