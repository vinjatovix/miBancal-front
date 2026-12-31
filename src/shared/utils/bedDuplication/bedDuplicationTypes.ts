import type { BedPosition } from '../../../types/Location/LocationLayout';

export const MAX_DUPLICATION_COPIES = 20;
export const MIN_DUPLICATION_COPIES = 1;
export const COPY_CLEARANCE_CM = 1;

export interface DuplicationRequest {
  readonly copies: number;
  readonly copyCrops: boolean;
  readonly sownToday?: boolean;
}

export interface CopyPlacement {
  readonly position: BedPosition;
  readonly rotation: number;
  readonly insideFrame: boolean;
}

export interface DuplicationOutcome {
  readonly copyIds: readonly string[];
  readonly withCrops: boolean;
  readonly outsideFrameCount: number;
  readonly needsFit: boolean;
}
