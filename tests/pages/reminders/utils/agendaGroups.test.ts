import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  dedupeById,
  groupAgenda,
  type AgendaGroup
} from '../../../../src/pages/reminders/utils/agendaGroups';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import { todayCalendarDate } from '../../../../src/shared/utils/todayCalendarDate';
import type { Reminder } from '../../../../src/types/Reminder/Reminder';
import {
  buildCompletedReminder,
  buildReminder,
  reminderId
} from '../../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../../fixtures/reminders/buildReminderPage';

const TIME_ZONES = [
  'UTC',
  'Europe/Madrid',
  'America/Los_Angeles',
  'Pacific/Auckland'
];

function pending(index: number, scheduledDate: string): Reminder {
  return buildReminder({ id: reminderId(index), scheduledDate });
}

function views(reminders: readonly Reminder[]) {
  return reminders.map((reminder) => toReminderView(reminder));
}

function summary(groups: readonly AgendaGroup[]) {
  return groups.map((group) => ({
    kind: group.kind,
    date: 'date' in group ? group.date : undefined,
    isTomorrow: 'isTomorrow' in group ? group.isTomorrow : undefined,
    ids: group.items.map((item) => item.view.id),
    overdue: group.items.map((item) => item.isOverdue)
  }));
}

describe('groupAgenda with the pending filter', () => {
  it('puts past days in overdue, then today, then one group per later day', () => {
    const groups = groupAgenda(
      views([
        pending(1, '2026-12-01'),
        pending(2, '2026-12-08'),
        pending(3, '2026-12-09'),
        pending(4, '2026-12-10'),
        pending(5, '2026-12-12'),
        pending(6, '2026-12-12')
      ]),
      '2026-12-09',
      'pending'
    );

    expect(summary(groups)).toEqual([
      {
        kind: 'overdue',
        date: undefined,
        isTomorrow: undefined,
        ids: [reminderId(1), reminderId(2)],
        overdue: [false, false]
      },
      {
        kind: 'today',
        date: '2026-12-09',
        isTomorrow: undefined,
        ids: [reminderId(3)],
        overdue: [false]
      },
      {
        kind: 'day',
        date: '2026-12-10',
        isTomorrow: true,
        ids: [reminderId(4)],
        overdue: [false]
      },
      {
        kind: 'day',
        date: '2026-12-12',
        isTomorrow: false,
        ids: [reminderId(5), reminderId(6)],
        overdue: [false, false]
      }
    ]);
  });

  it('never emits empty groups', () => {
    const groups = groupAgenda(
      views([pending(1, '2026-12-15')]),
      '2026-12-09',
      'pending'
    );

    expect(groups.map((group) => group.kind)).toEqual(['day']);
  });

  it('returns no groups without reminders', () => {
    expect(groupAgenda([], '2026-12-09', 'pending')).toEqual([]);
  });

  it('orders the days even when they arrive out of order', () => {
    const groups = groupAgenda(
      views([pending(1, '2026-12-12'), pending(2, '2026-12-10')]),
      '2026-12-09',
      'pending'
    );

    expect(groups.map((group) => ('date' in group ? group.date : ''))).toEqual([
      '2026-12-10',
      '2026-12-12'
    ]);
  });
});

describe('groupAgenda with another status filter', () => {
  it('groups every day and flags only past pending reminders', () => {
    const groups = groupAgenda(
      views([
        buildCompletedReminder({
          id: reminderId(1),
          scheduledDate: '2026-12-01'
        }),
        pending(2, '2026-12-01'),
        pending(3, '2026-12-09'),
        pending(4, '2026-12-10')
      ]),
      '2026-12-09',
      'all'
    );

    expect(summary(groups)).toEqual([
      {
        kind: 'day',
        date: '2026-12-01',
        isTomorrow: false,
        ids: [reminderId(1), reminderId(2)],
        overdue: [false, true]
      },
      {
        kind: 'today',
        date: '2026-12-09',
        isTomorrow: undefined,
        ids: [reminderId(3)],
        overdue: [false]
      },
      {
        kind: 'day',
        date: '2026-12-10',
        isTomorrow: true,
        ids: [reminderId(4)],
        overdue: [false]
      }
    ]);
  });
});

describe.each(TIME_ZONES)('groupAgenda around midnight in %s', (timeZone) => {
  let previousTimeZone: string | undefined;

  beforeEach(() => {
    previousTimeZone = process.env.TZ;
    process.env.TZ = timeZone;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    if (previousTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimeZone;
  });

  const agenda = views([
    pending(1, '2026-12-08'),
    pending(2, '2026-12-09'),
    pending(3, '2026-12-10')
  ]);

  it('keeps the local day at 23:59', () => {
    vi.setSystemTime(new Date(2026, 11, 9, 23, 59));

    const groups = groupAgenda(agenda, todayCalendarDate(), 'pending');

    expect(summary(groups).map(({ kind, ids }) => [kind, ids])).toEqual([
      ['overdue', [reminderId(1)]],
      ['today', [reminderId(2)]],
      ['day', [reminderId(3)]]
    ]);
  });

  it('moves to the next local day at 00:01', () => {
    vi.setSystemTime(new Date(2026, 11, 10, 0, 1));

    const groups = groupAgenda(agenda, todayCalendarDate(), 'pending');

    expect(summary(groups).map(({ kind, ids }) => [kind, ids])).toEqual([
      ['overdue', [reminderId(1), reminderId(2)]],
      ['today', [reminderId(3)]]
    ]);
  });
});

describe('dedupeById', () => {
  it('flattens the pages keeping the first occurrence of each id', () => {
    const first = {
      ...pending(1, '2026-12-09'),
      permission: 'owner' as const
    };
    const repeated = {
      ...pending(1, '2026-12-09'),
      permission: 'owner' as const,
      version: 9
    };

    const reminders = dedupeById([
      buildReminderPage([first, pending(2, '2026-12-10')]),
      buildReminderPage([repeated, pending(3, '2026-12-11')], { page: 2 })
    ]);

    expect(reminders.map((reminder) => reminder.id)).toEqual([
      reminderId(1),
      reminderId(2),
      reminderId(3)
    ]);
    expect(reminders[0]).toBe(first);
  });
});
