import type { Reminder } from '../../../src/types/Reminder/Reminder';

export const REMINDER_USER_ID = '00000000-0000-4000-8000-000000000001';
export const REMINDER_USERNAME = 'hortelano';
export const REMINDER_BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
export const REMINDER_OTHER_BED_ID = '4fa85f64-5717-4562-b3fc-2c963f66afa7';
export const REMINDER_CROP_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
export const REMINDER_ID = '6f1c2d3e-4b5a-4968-8776-5a4b3c2d1e0f';

export function buildReminder(overrides: Partial<Reminder> = {}): Reminder {
  return {
    id: REMINDER_ID,
    userId: REMINDER_USER_ID,
    scope: 'bed',
    bedId: REMINDER_BED_ID,
    type: 'watering',
    scheduledDate: '2026-12-10',
    status: 'pending',
    origin: 'user',
    metadata: {
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
      createdBy: REMINDER_USERNAME,
      updatedAt: new Date('2026-12-01T10:00:00.000Z'),
      updatedBy: REMINDER_USERNAME
    },
    version: 0,
    ...overrides
  };
}

export function buildCropReminder(overrides: Partial<Reminder> = {}): Reminder {
  return buildReminder({
    scope: 'crops',
    plantInstanceIds: [REMINDER_CROP_ID],
    ...overrides
  });
}

export function buildCompletedReminder(
  overrides: Partial<Reminder> = {}
): Reminder {
  return buildReminder({
    status: 'completed',
    resolvedAt: '2026-12-09T08:30:00.000Z',
    version: 1,
    ...overrides
  });
}

export function buildDismissedReminder(
  overrides: Partial<Reminder> = {}
): Reminder {
  return buildReminder({
    status: 'dismissed',
    resolvedAt: '2026-12-09T08:30:00.000Z',
    dismissedReason: 'Ha llovido mucho',
    version: 1,
    ...overrides
  });
}

export function reminderId(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}
