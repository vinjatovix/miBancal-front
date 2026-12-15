import type { BedPosition } from '../Location/LocationLayout';

export interface BedCopyItem {
  readonly id: string;
  readonly position: BedPosition;
}

export interface CopyBedRequest {
  readonly includeCrops: boolean;
  readonly copies: readonly BedCopyItem[];
}

export type BedCopyConflictType = 'bedOverlap' | 'concurrentModification';

export interface BedCopyConflictErrorDetail {
  readonly conflictType?: BedCopyConflictType;
  readonly bedId?: string;
  readonly copyIndex?: string;
  readonly locationId?: string;
}
