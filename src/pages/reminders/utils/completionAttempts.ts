import { getReminder } from '../../../services/reminders.service';
import {
  completeReminder,
  undoReminderCompletion
} from '../../../services/reminderCompletion.service';
import { ApiError } from '../../../shared/errors/ApiError';
import {
  REMINDER_STATUSES,
  type Reminder
} from '../../../types/Reminder/Reminder';
import type {
  CompletedReminder,
  CompleteReminderRequest
} from '../../../types/Reminder/ReminderCompletion';

export const ATTEMPT_RESULTS = {
  saved: 'saved',
  foundDone: 'foundDone',
  failed: 'failed',
  missing: 'missing'
} as const;

export interface FailedAttempt {
  readonly kind: typeof ATTEMPT_RESULTS.failed;
  readonly error: unknown;
  readonly current?: Reminder;
}

interface FoundDone {
  readonly kind: typeof ATTEMPT_RESULTS.foundDone;
  readonly reminder: Reminder;
  readonly wasAnswerLost: boolean;
}

interface MissingReminder {
  readonly kind: typeof ATTEMPT_RESULTS.missing;
}

type UnsavedAttempt = FoundDone | FailedAttempt | MissingReminder;

export type CompletionAttempt =
  | (CompletedReminder & { readonly kind: typeof ATTEMPT_RESULTS.saved })
  | UnsavedAttempt;

export type UndoAttempt =
  | {
      readonly kind: typeof ATTEMPT_RESULTS.saved;
      readonly reminder: Reminder;
    }
  | UnsavedAttempt;

const NOT_FOUND = 404;
const STATUSES_TO_READ_AGAIN: ReadonlySet<number> = new Set([
  NOT_FOUND,
  409,
  412
]);
const FIRST_SERVER_ERROR = 500;

function isLostAnswer(error: unknown): boolean {
  return !(error instanceof ApiError) || error.status >= FIRST_SERVER_ERROR;
}

function leavesDoubt(error: unknown): boolean {
  return (
    isLostAnswer(error) ||
    (error instanceof ApiError && STATUSES_TO_READ_AGAIN.has(error.status))
  );
}

async function readAfter(
  error: unknown,
  id: string,
  isDone: (reminder: Reminder) => boolean
): Promise<UnsavedAttempt> {
  if (!leavesDoubt(error)) return { kind: ATTEMPT_RESULTS.failed, error };
  try {
    const current = await getReminder(id);
    return isDone(current)
      ? {
          kind: ATTEMPT_RESULTS.foundDone,
          reminder: current,
          wasAnswerLost: isLostAnswer(error)
        }
      : { kind: ATTEMPT_RESULTS.failed, error, current };
  } catch (readError) {
    return readError instanceof ApiError && readError.status === NOT_FOUND
      ? { kind: ATTEMPT_RESULTS.missing }
      : { kind: ATTEMPT_RESULTS.failed, error };
  }
}

function isPending({ status }: Reminder): boolean {
  return status === REMINDER_STATUSES.pending;
}

export async function attemptCompletion(
  reminder: Reminder,
  request: CompleteReminderRequest
): Promise<CompletionAttempt> {
  try {
    const completed = await completeReminder(reminder, request);
    return { kind: ATTEMPT_RESULTS.saved, ...completed };
  } catch (error) {
    return readAfter(error, reminder.id, (current) => !isPending(current));
  }
}

export async function attemptUndo(reminder: Reminder): Promise<UndoAttempt> {
  try {
    return {
      kind: ATTEMPT_RESULTS.saved,
      reminder: await undoReminderCompletion(reminder)
    };
  } catch (error) {
    return readAfter(error, reminder.id, isPending);
  }
}
