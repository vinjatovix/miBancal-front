import { describe, expect, it } from 'vitest';

import {
  hasAgendaChanged,
  type ReminderComparisonItem
} from '../../../../src/pages/reminders/utils/agendaPolling';

const BASE_REMINDER_A: ReminderComparisonItem = {
  id: 'reminder-1',
  status: 'pending',
  scheduledDate: '2026-12-29'
};

const BASE_REMINDER_B: ReminderComparisonItem = {
  id: 'reminder-2',
  status: 'pending',
  scheduledDate: '2026-12-30'
};

describe('hasAgendaChanged', () => {
  it('returns false when both lists are empty', () => {
    const reference: ReminderComparisonItem[] = [];
    const current: ReminderComparisonItem[] = [];

    const changed = hasAgendaChanged(reference, current);

    expect(changed).toBe(false);
  });

  it('returns false when lists contain identical items in the same order', () => {
    const reference = [BASE_REMINDER_A, BASE_REMINDER_B];
    const current = [BASE_REMINDER_A, BASE_REMINDER_B];

    const changed = hasAgendaChanged(reference, current);

    expect(changed).toBe(false);
  });

  it('returns false when lists contain identical items in different order', () => {
    const reference = [BASE_REMINDER_A, BASE_REMINDER_B];
    const current = [BASE_REMINDER_B, BASE_REMINDER_A];

    const changed = hasAgendaChanged(reference, current);

    expect(changed).toBe(false);
  });

  it('returns true when an item is added', () => {
    const reference = [BASE_REMINDER_A];
    const current = [BASE_REMINDER_A, BASE_REMINDER_B];

    const changed = hasAgendaChanged(reference, current);

    expect(changed).toBe(true);
  });

  it('returns true when an item is removed', () => {
    const reference = [BASE_REMINDER_A, BASE_REMINDER_B];
    const current = [BASE_REMINDER_A];

    const changed = hasAgendaChanged(reference, current);

    expect(changed).toBe(true);
  });

  it('returns true when an item has a modified status', () => {
    const reference = [BASE_REMINDER_A];
    const current: ReminderComparisonItem[] = [
      {
        ...BASE_REMINDER_A,
        status: 'completed'
      }
    ];

    const changed = hasAgendaChanged(reference, current);

    expect(changed).toBe(true);
  });

  it('returns true when an item has a modified scheduled date', () => {
    const reference = [BASE_REMINDER_A];
    const current: ReminderComparisonItem[] = [
      {
        ...BASE_REMINDER_A,
        scheduledDate: '2026-12-31'
      }
    ];

    const changed = hasAgendaChanged(reference, current);

    expect(changed).toBe(true);
  });

  it('returns true when an item has a replaced identifier with same count', () => {
    const reference = [BASE_REMINDER_A];
    const current: ReminderComparisonItem[] = [
      {
        ...BASE_REMINDER_A,
        id: 'reminder-replaced'
      }
    ];

    const changed = hasAgendaChanged(reference, current);

    expect(changed).toBe(true);
  });
});
