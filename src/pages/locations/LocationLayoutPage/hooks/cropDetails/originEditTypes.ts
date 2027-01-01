import type { CropOrigin } from '../../../../../shared/utils/cropOrigin';
import type { BoughtSeedling } from '../../../../../types/PlantInstance/PlantInstance';
import type { DetailedCrop } from './cropDetailsOf';

export interface OriginEdit {
  readonly origin?: CropOrigin;
  readonly plantedAt?: string;
  readonly sownAtEstimated?: boolean;
  readonly nursery?: string;
}

export interface CropWithOrigin extends DetailedCrop {
  readonly origin: CropOrigin;
  readonly seedling: BoughtSeedling | null;
}
