import type { PaginationResult } from '../Pagination';
import type { Range } from '../Range';
import type {
  Coordinates,
  CropEndReason,
  CropGrowthStatus
} from './PlantInstance';

export type CropStayEndReason = CropEndReason | 'transplanted' | 'handed_over';

export interface CropHistoryEntry {
  readonly plantInstanceId: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly familyId?: string;
  readonly genus?: string;
  readonly spacingCm?: Range;
  readonly position?: Coordinates;
  readonly seedLotId?: string;
  readonly holeId?: string;
  readonly sownAt: string;
  readonly enteredAt: string;
  readonly endedAt?: string;
  readonly removedAt?: string;
  readonly endReason?: CropStayEndReason;
  readonly growthStatus: CropGrowthStatus;
}

export interface PaginatedCropHistory {
  readonly data: readonly CropHistoryEntry[];
  readonly pagination: PaginationResult;
}
