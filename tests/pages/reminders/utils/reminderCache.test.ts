import type { InfiniteData } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import {
  removeReminderFromPages,
  replaceReminderInPages
} from '../../../../src/pages/reminders/utils/reminderCache';
import type { ReminderListPage } from '../../../../src/types/Reminder/Reminder';
import {
  buildDismissedReminder,
  buildReminder,
  reminderId
} from '../../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../../fixtures/reminders/buildReminderPage';

function data(): InfiniteData<ReminderListPage> {
  return {
    pages: [
      buildReminderPage(
        [
          buildReminder({ id: reminderId(1) }),
          buildReminder({ id: reminderId(2) })
        ],
        { page: 1, totalPages: 2, totalItems: 3 }
      ),
      buildReminderPage([buildReminder({ id: reminderId(3) })], {
        page: 2,
        totalPages: 2,
        totalItems: 3
      })
    ],
    pageParams: [1, 2]
  };
}

describe('replaceReminderInPages', () => {
  it('replaces the reminder in its page and keeps the order', () => {
    const updated = buildReminder({
      id: reminderId(3),
      version: 4,
      notes: 'Hecho'
    });

    const result = replaceReminderInPages(data(), updated);

    expect(result?.pages[1]?.data).toEqual([
      { ...updated, permission: 'owner' }
    ]);
    expect(result?.pages[0]?.data.map((reminder) => reminder.id)).toEqual([
      reminderId(1),
      reminderId(2)
    ]);
    expect(result?.pageParams).toEqual([1, 2]);
  });

  it('preserves previous permission and locationId when replacement lacks them', () => {
    const current = {
      pages: [
        buildReminderPage([
          buildReminder({
            id: reminderId(1),
            permission: 'editor',
            locationId: 'loc-shared'
          })
        ])
      ],
      pageParams: [1]
    };
    const updated = buildReminder({
      id: reminderId(1),
      version: 2,
      permission: undefined,
      locationId: undefined
    });

    const result = replaceReminderInPages(current, updated);

    expect(result?.pages[0]?.data[0]?.permission).toBe('editor');
    expect(result?.pages[0]?.data[0]?.locationId).toBe('loc-shared');
  });

  it('forgets the fields that the server no longer sends', () => {
    const current = {
      pages: [
        buildReminderPage([
          buildDismissedReminder({
            id: reminderId(1),
            dismissedReason: 'Ha llovido',
            notes: 'Solo al atardecer'
          })
        ])
      ],
      pageParams: [1]
    };
    const reopened = buildReminder({ id: reminderId(1), version: 2 });

    const result = replaceReminderInPages(current, reopened);

    expect(result?.pages[0]?.data[0]).not.toHaveProperty('dismissedReason');
    expect(result?.pages[0]?.data[0]).not.toHaveProperty('resolvedAt');
  });

  it('returns the same data when the reminder is not there', () => {
    const current = data();

    expect(
      replaceReminderInPages(current, buildReminder({ id: reminderId(9) }))
    ).toBe(current);
  });

  it('returns undefined without data', () => {
    expect(replaceReminderInPages(undefined, buildReminder())).toBeUndefined();
  });
});

describe('removeReminderFromPages', () => {
  it('removes the reminder from every page without touching the pagination', () => {
    const current = data();

    const result = removeReminderFromPages(current, reminderId(2));

    expect(result?.pages[0]?.data.map((reminder) => reminder.id)).toEqual([
      reminderId(1)
    ]);
    expect(result?.pages[0]?.pagination).toEqual(current.pages[0]?.pagination);
    expect(result?.pages[1]).toBe(current.pages[1]);
  });

  it('returns the same data when the reminder is not there', () => {
    const current = data();

    expect(removeReminderFromPages(current, reminderId(9))).toBe(current);
  });

  it('returns undefined without data', () => {
    expect(removeReminderFromPages(undefined, reminderId(9))).toBeUndefined();
  });
});
