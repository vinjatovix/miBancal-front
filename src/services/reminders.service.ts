import type {
  CreateReminderRequest,
  Reminder,
  ReminderListPage,
  UpdateReminderRequest
} from '../types/Reminder/Reminder';
import { apiFetch } from './api';
import {
  buildReminderListQuery,
  type ReminderListRequest
} from './reminderListQuery';

const REMINDERS_PATH = '/api/v1/reminders';

export function reminderPath(id: string): string {
  return `${REMINDERS_PATH}/${id}`;
}

export function reminderEntityTag(reminder: Reminder): string {
  return `"${reminder.version}"`;
}

export function getReminderPage(
  request: ReminderListRequest
): Promise<ReminderListPage> {
  return apiFetch(`${REMINDERS_PATH}?${buildReminderListQuery(request)}`);
}

export function getReminder(id: string): Promise<Reminder> {
  return apiFetch(reminderPath(id));
}

export function createReminder(
  input: CreateReminderRequest
): Promise<Reminder> {
  return apiFetch(REMINDERS_PATH, {
    method: 'POST',
    body: JSON.stringify(input)
  });
}

export function updateReminder(
  reminder: Reminder,
  patch: UpdateReminderRequest
): Promise<Reminder> {
  return apiFetch(reminderPath(reminder.id), {
    method: 'PATCH',
    headers: { 'If-Match': reminderEntityTag(reminder) },
    body: JSON.stringify(patch)
  });
}

export async function deleteReminder(reminder: Reminder): Promise<void> {
  await apiFetch<void>(reminderPath(reminder.id), {
    method: 'DELETE',
    headers: { 'If-Match': reminderEntityTag(reminder) }
  });
}
