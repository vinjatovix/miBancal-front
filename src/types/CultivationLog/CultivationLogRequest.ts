import type { RecordableWork } from './CultivationLogEntry';

export interface BedWorkTarget {
  readonly scope: 'bed';
  readonly bedId: string;
}

export interface CropWorkTarget {
  readonly scope: 'instance';
  readonly plantInstanceId: string;
}

export interface CropSetWorkTarget {
  readonly scope: 'crops';
  readonly bedId: string;
  readonly plantInstanceIds: readonly string[];
}

interface RequestedEntry {
  readonly id: string;
  readonly date: string;
  readonly notes?: string;
}

export type RecordCultivationLogEntryRequest = RequestedEntry &
  (BedWorkTarget | CropWorkTarget | CropSetWorkTarget) &
  RecordableWork;
