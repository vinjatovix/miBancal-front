import type { BedPosition } from '../../../types/Location/LocationLayout';

export const MAX_DUPLICATION_COPIES = 20;
export const MIN_DUPLICATION_COPIES = 1;
export const MAX_BED_NAME_LENGTH = 200;
export const COPY_CLEARANCE_CM = 1;
export const MAX_NAME_ATTEMPTS = 3;

export interface DuplicationRequest {
  readonly copies: number;
  readonly copyCrops: boolean;
}

export interface CopyPlacement {
  readonly position: BedPosition;
  readonly rotation: number;
  readonly insideFrame: boolean;
}

export interface DuplicatedBed {
  readonly id: string;
  readonly name: string;
  readonly placed: boolean;
  readonly outsideFrame: boolean;
  readonly outsideView: boolean;
  readonly cropsCopied: boolean | null;
}

export type DuplicationLayoutError = null | 'concurrency' | 'other';

export interface DuplicationResult {
  readonly requested: number;
  readonly created: readonly DuplicatedBed[];
  readonly failedAt: number | null;
  readonly layoutError: DuplicationLayoutError;
  readonly cropsRequested: boolean;
}

export interface DuplicationProgress {
  readonly current: number;
  readonly total: number;
}

export interface DuplicationSummaryFigures {
  readonly placedCount: number;
  readonly outsideFrameCount: number;
  readonly unplacedNames: readonly string[];
  readonly withoutCropsNames: readonly string[];
  readonly isComplete: boolean;
}
