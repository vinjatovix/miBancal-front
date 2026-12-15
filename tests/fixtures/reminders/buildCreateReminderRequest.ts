import type { CreateReminderRequest } from '../../../src/types/Reminder/Reminder';
import {
  REMINDER_BED_ID,
  REMINDER_CROP_ID,
  REMINDER_ID
} from './buildReminder';

export function buildCreateReminderRequest(
  overrides: Partial<CreateReminderRequest> = {}
): CreateReminderRequest {
  return {
    id: REMINDER_ID,
    scope: 'bed',
    bedId: REMINDER_BED_ID,
    type: 'watering',
    scheduledDate: '2026-12-10',
    ...overrides
  };
}

export function buildCreateCropReminderRequest(
  overrides: Partial<CreateReminderRequest> = {}
): CreateReminderRequest {
  return buildCreateReminderRequest({
    scope: 'crops',
    plantInstanceIds: [REMINDER_CROP_ID],
    notes: 'Regar por la mañana',
    ...overrides
  });
}
