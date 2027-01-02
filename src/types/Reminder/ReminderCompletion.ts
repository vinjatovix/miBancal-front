import type {
  CultivationLogEntry,
  HarvestWork,
  PruningWork,
  RecordableWork,
  RecoveryWork
} from '../CultivationLog/CultivationLogEntry';
import type { Reminder } from './Reminder';

export const COMPLETION_UNDO = {
  undoable: 'undoable',
  notRecorded: 'notRecorded',
  forbidden: 'forbidden'
} as const;

export type CompletionUndo =
  (typeof COMPLETION_UNDO)[keyof typeof COMPLETION_UNDO];

export interface HarvestedSpecies {
  readonly plantId: string;
  readonly yieldGrams?: number;
}

export interface HarvestCompletion {
  readonly type: HarvestWork['type'];
  readonly harvests: readonly HarvestedSpecies[];
}

export type CompletedWork =
  | Exclude<RecordableWork, HarvestWork | PruningWork | RecoveryWork>
  | Omit<PruningWork, 'plantId'>
  | HarvestCompletion;

export type CompleteReminderRequest = CompletedWork & {
  readonly date: string;
  readonly notes?: string;
};

export interface CompletedReminder {
  readonly reminder: Reminder;
  readonly entries: readonly CultivationLogEntry[];
  readonly nextReminders: readonly Reminder[];
}

export interface ReminderCompletion {
  readonly undo: CompletionUndo;
  readonly entries: readonly CultivationLogEntry[];
}
