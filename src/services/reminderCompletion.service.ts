import type { Reminder } from '../types/Reminder/Reminder';
import type {
  CompletedReminder,
  CompleteReminderRequest,
  ReminderCompletion
} from '../types/Reminder/ReminderCompletion';
import { apiFetch } from './api';
import { reminderEntityTag, reminderPath } from './reminders.service';

function completionPath(id: string): string {
  return `${reminderPath(id)}/completion`;
}

export function completeReminder(
  reminder: Reminder,
  request: CompleteReminderRequest
): Promise<CompletedReminder> {
  return apiFetch(completionPath(reminder.id), {
    method: 'POST',
    headers: { 'If-Match': reminderEntityTag(reminder) },
    body: JSON.stringify(request)
  });
}

export function correctReminderCompletion(
  reminder: Reminder,
  request: CompleteReminderRequest
): Promise<CompletedReminder> {
  return apiFetch(completionPath(reminder.id), {
    method: 'PUT',
    headers: { 'If-Match': reminderEntityTag(reminder) },
    body: JSON.stringify(request)
  });
}

export function getReminderCompletion(id: string): Promise<ReminderCompletion> {
  return apiFetch(completionPath(id));
}

export function undoReminderCompletion(reminder: Reminder): Promise<Reminder> {
  return apiFetch(completionPath(reminder.id), {
    method: 'DELETE',
    headers: { 'If-Match': reminderEntityTag(reminder) }
  });
}
