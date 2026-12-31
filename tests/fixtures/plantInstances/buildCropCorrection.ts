import type {
  CropCorrection,
  CropCorrectionTransition
} from '../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import type { CropToCorrect } from '../../../src/pages/locations/LocationLayoutPage/hooks/plantingHistoryRecords';

export const SAVED_SOWING_DAY = '2026-12-25';
export const CORRECTED_SOWING_DAY = '2026-12-04';

const SAVED_DATES = {
  sownAt: SAVED_SOWING_DAY,
  plantedAt: null,
  arrivedAt: null,
  lastTransplantAt: null
} as const;

export function buildCropCorrection(
  overrides: Partial<CropCorrection> = {}
): CropCorrection {
  return {
    cropName: 'Tomate',
    base: { sownAt: SAVED_SOWING_DAY },
    changes: { sownAt: CORRECTED_SOWING_DAY },
    dates: SAVED_DATES,
    version: 1,
    ...overrides
  };
}

export function buildCorrectionTransition(
  overrides: Partial<CropCorrectionTransition> = {}
): CropCorrectionTransition {
  return {
    cropId: 'crop-1',
    cropName: 'Tomate',
    from: { sownAt: SAVED_SOWING_DAY },
    to: { sownAt: CORRECTED_SOWING_DAY },
    dates: SAVED_DATES,
    version: 1,
    ...overrides
  };
}

export function buildCropToCorrect({
  values,
  ...overrides
}: Partial<Omit<CropToCorrect, 'values'>> & {
  readonly values?: Partial<CropToCorrect['values']>;
} = {}): CropToCorrect {
  return {
    cropId: 'crop-1',
    cropName: 'Tomate',
    values: {
      sownAt: SAVED_SOWING_DAY,
      sownHere: false,
      boughtSeedling: null,
      seedLotId: null,
      variety: null,
      notes: null,
      ...values
    },
    changes: { sownAt: CORRECTED_SOWING_DAY },
    dates: SAVED_DATES,
    version: 1,
    ...overrides
  };
}
