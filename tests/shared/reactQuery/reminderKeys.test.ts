import { describe, expect, it } from 'vitest';

import {
  reminderKeys,
  reminderMutationKeys
} from '../../../src/shared/reactQuery/reminderKeys';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const OTHER_USER_ID = '00000000-0000-4000-8000-000000000002';
const REMINDER_ID = '6f1c2d3e-4b5a-4968-8776-5a4b3c2d1e0f';
const FILTERS = { status: 'pending' as const };

describe('reminderKeys', () => {
  it('scopes every key to the user', () => {
    expect(reminderKeys.all(USER_ID)).toEqual(['reminders', USER_ID]);
  });

  it('builds the lists key under the user scope', () => {
    expect(reminderKeys.lists(USER_ID)).toEqual(['reminders', USER_ID, 'list']);
  });

  it('builds a list key with its filters', () => {
    expect(reminderKeys.list(USER_ID, FILTERS)).toEqual([
      'reminders',
      USER_ID,
      'list',
      FILTERS
    ]);
  });

  it('builds the detail key of one reminder', () => {
    expect(reminderKeys.detail(USER_ID, REMINDER_ID)).toEqual([
      'reminders',
      USER_ID,
      'detail',
      REMINDER_ID
    ]);
  });

  it('makes lists a prefix of every list', () => {
    const lists = reminderKeys.lists(USER_ID);
    const list = reminderKeys.list(USER_ID, { status: 'all', type: 'pruning' });

    expect(list.slice(0, lists.length)).toEqual(lists);
  });

  it('never shares a list key between different users', () => {
    expect(reminderKeys.list(USER_ID, FILTERS)).not.toEqual(
      reminderKeys.list(OTHER_USER_ID, FILTERS)
    );
  });

  it('never shares a detail key between different users', () => {
    expect(reminderKeys.detail(USER_ID, REMINDER_ID)).not.toEqual(
      reminderKeys.detail(OTHER_USER_ID, REMINDER_ID)
    );
  });
});

describe('reminderMutationKeys', () => {
  it('groups every reminder mutation', () => {
    expect(reminderMutationKeys.all).toEqual(['reminders', 'mutation']);
  });
});
