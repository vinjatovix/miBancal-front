import { personName } from '../../../shared/utils/gardenSharing';
import type { Reminder } from '../../../types/Reminder/Reminder';

export interface ReminderAuthors {
  readonly creator?: string;
  readonly closer?: string;
}

function nameOfOther(
  username: string | undefined,
  currentUsername: string | undefined
): string | undefined {
  return username === currentUsername ? undefined : personName(username);
}

function wasClosedByPerson({ status, resolutionCode }: Reminder): boolean {
  const isClosed = status === 'completed' || status === 'dismissed';
  return isClosed && resolutionCode === undefined;
}

export function reminderAuthors(
  reminder: Reminder,
  currentUsername?: string
): ReminderAuthors {
  const { createdBy, updatedBy } = reminder.metadata;
  const creator =
    reminder.origin === 'user'
      ? nameOfOther(createdBy, currentUsername)
      : undefined;
  const closer = wasClosedByPerson(reminder)
    ? nameOfOther(updatedBy, currentUsername)
    : undefined;
  return {
    ...(creator ? { creator } : {}),
    ...(closer ? { closer } : {})
  };
}
