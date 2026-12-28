import { personName } from '../../../shared/utils/gardenSharing';
import type { Reminder } from '../../../types/Reminder/Reminder';

export interface ReminderAuthors {
  readonly creator?: string;
  readonly closer?: string;
  readonly closerVerb?: 'completed' | 'dismissed';
}

export function reminderAuthors(
  reminder: Reminder,
  currentUserId?: string
): ReminderAuthors {
  const isUserMade = reminder.origin === 'user';
  const rawCreator = isUserMade ? reminder.metadata.createdBy : undefined;
  const creator =
    rawCreator && rawCreator !== currentUserId
      ? personName(rawCreator)
      : undefined;

  const isCompleted = reminder.status === 'completed';
  const isDismissed = reminder.status === 'dismissed';
  const isClosedByApp = reminder.resolutionCode !== undefined;

  let closer: string | undefined;
  let closerVerb: 'completed' | 'dismissed' | undefined;

  if ((isCompleted || isDismissed) && !isClosedByApp) {
    const rawCloser = reminder.metadata.updatedBy;
    if (rawCloser && rawCloser !== currentUserId) {
      closer = personName(rawCloser);
      closerVerb = isCompleted ? 'completed' : 'dismissed';
    }
  }

  return {
    ...(creator ? { creator } : {}),
    ...(closer && closerVerb ? { closer, closerVerb } : {})
  };
}
