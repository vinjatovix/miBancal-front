import type { BedPosition } from '../Location/LocationLayout';

export interface BedCopyItem {
  readonly id: string;
  readonly position: BedPosition;
}

export interface CopyBedRequest {
  readonly includeCrops: boolean;
  readonly sownHere?: boolean;
  readonly copies: readonly BedCopyItem[];
}

export type BedCopyConflictType =
  'bedOverlap' | 'structureBoundary' | 'concurrentModification';

export interface BedCopyConflictErrorDetail {
  readonly conflictType?: BedCopyConflictType;
  readonly bedId?: string;
  readonly copyIndex?: string;
  readonly greenhouseId?: string;
  readonly locationId?: string;
}
