import {
  initialReminderFormValues,
  type ReminderFormValues,
  type ReminderSelectionTarget
} from '../../../src/pages/reminders/utils/reminderFormValues';
import { REMINDER_TYPES } from '../../../src/types/Reminder/Reminder';
import { SECOND_TOMATO_CROP_ID } from './buildGardenBed';
import { REMINDER_BED_ID, REMINDER_CROP_ID } from './buildReminder';

export const REMINDER_FORM_TODAY = '2026-12-09';

export const REMINDER_SELECTION: ReminderSelectionTarget = {
  bedId: REMINDER_BED_ID,
  bedName: 'Bancal Sur',
  plantInstanceIds: [SECOND_TOMATO_CROP_ID, REMINDER_CROP_ID],
  plantNames: ['tomate', 'tomate'],
  skippedCount: 1
};

export function buildReminderFormValues(
  overrides: Partial<ReminderFormValues> = {}
): ReminderFormValues {
  return {
    ...initialReminderFormValues(REMINDER_FORM_TODAY),
    bedId: REMINDER_BED_ID,
    type: REMINDER_TYPES.watering,
    ...overrides
  };
}
