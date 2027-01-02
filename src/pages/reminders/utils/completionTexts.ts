import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/reminderCompletion';
import { ApiError } from '../../../shared/errors/ApiError';
import { formatCalendarDay } from '../../../shared/utils/calendarDay';
import {
  REMINDER_STATUSES,
  type Reminder
} from '../../../types/Reminder/Reminder';
import type { FailedAttempt } from './completionAttempts';
import { reminderAuthors } from './reminderAuthors';
import { reminderErrorText } from './reminderTexts';
import { REMINDER_WRITES } from './reminderWriteErrors';

const FORBIDDEN = 403;
const NOT_FOUND = 404;
const CONFLICT = 409;
const FIRST_SERVER_ERROR = 500;

function statusOf(error: unknown): number | undefined {
  return error instanceof ApiError ? error.status : undefined;
}

export function recordedText(
  nextReminders: readonly Reminder[],
  today: string
): string {
  const [next] = nextReminders
    .map(({ scheduledDate }) => scheduledDate)
    .sort((left, right) => left.localeCompare(right));
  return next
    ? t('reminderCompletion.toast.recordedNext', {
        date: formatCalendarDay(next, today)
      })
    : t('reminderCompletion.toast.recorded');
}

export function foundClosedText(
  reminder: Reminder,
  currentUsername: string | undefined
): string {
  if (reminder.status === REMINDER_STATUSES.dismissed) {
    return t('reminderCompletion.toast.dismissedBefore');
  }
  const { closer } = reminderAuthors(reminder, currentUsername);
  return closer
    ? t('reminderCompletion.toast.completedByOther', { name: closer })
    : t('reminderCompletion.toast.completedBefore');
}

function failedAttemptText({ error, current }: FailedAttempt): string {
  if (!(error instanceof ApiError) || error.status >= FIRST_SERVER_ERROR) {
    return t(
      current
        ? 'reminderCompletion.errors.notSaved'
        : 'reminderCompletion.errors.unconfirmed'
    );
  }
  if (error.status === CONFLICT) {
    return t('reminderCompletion.errors.changedMeanwhile');
  }
  return reminderErrorText(error, REMINDER_WRITES.update);
}

export function failedCompletionText(attempt: FailedAttempt): string {
  return attempt.current && statusOf(attempt.error) === NOT_FOUND
    ? t('reminderCompletion.errors.placeMissing')
    : failedAttemptText(attempt);
}

export function failedUndoText(attempt: FailedAttempt): string {
  return statusOf(attempt.error) === FORBIDDEN
    ? t('reminderCompletion.errors.undoForbidden')
    : failedAttemptText(attempt);
}
