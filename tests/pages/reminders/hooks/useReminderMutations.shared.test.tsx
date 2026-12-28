import { QueryClient, type InfiniteData } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useReminderMutations } from '../../../../src/pages/reminders/hooks/useReminderMutations';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import {
  getReminder,
  updateReminder
} from '../../../../src/services/reminders.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { bedKeys } from '../../../../src/shared/reactQuery/bedKeys';
import { reminderKeys } from '../../../../src/shared/reactQuery/reminderKeys';
import type {
  Reminder,
  ReminderListPage
} from '../../../../src/types/Reminder/Reminder';
import { buildReminder } from '../../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../../fixtures/reminders/buildReminderPage';
import {
  createLogHookHarness,
  LOG_USER_ID,
  signInLogUser
} from '../../cultivationLog/cultivationLogHookHarness';

vi.mock('../../../../src/services/reminders.service', () => ({
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn(),
  getReminder: vi.fn()
}));

const mockedUpdate = vi.mocked(updateReminder);
const mockedGet = vi.mocked(getReminder);

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
});

function seedSharedReminder(queryClient: QueryClient, initial: Reminder) {
  const listKey = reminderKeys.lists(LOG_USER_ID);
  const data: InfiniteData<ReminderListPage> = {
    pages: [buildReminderPage([initial])],
    pageParams: [1]
  };
  queryClient.setQueryData(listKey, data);
}

describe('useReminderMutations (shared reminder cache preservation)', () => {
  it('preserves permission and locationId in cached reminder after PATCH', async () => {
    const initial = buildReminder({
      id: 'rem-1',
      version: 1,
      permission: 'editor',
      locationId: 'loc-shared'
    });
    const patchResponse = buildReminder({
      id: 'rem-1',
      version: 2,
      status: 'completed',
      permission: undefined,
      locationId: undefined
    });
    mockedUpdate.mockResolvedValue(patchResponse);

    const harness = createLogHookHarness();
    seedSharedReminder(harness.queryClient, initial);

    const { result } = renderHook(() => useReminderMutations(), {
      wrapper: harness.wrapper
    });

    await act(async () => {
      await result.current.update(toReminderView(initial), {
        status: 'completed'
      });
    });

    const cached = harness.queryClient.getQueryData<
      InfiniteData<ReminderListPage>
    >(reminderKeys.lists(LOG_USER_ID));
    expect(cached?.pages[0]?.data[0]?.permission).toBe('editor');
    expect(cached?.pages[0]?.data[0]?.locationId).toBe('loc-shared');
  });

  it('preserves permission and locationId in cached reminder after 412 refetch', async () => {
    const initial = buildReminder({
      id: 'rem-1',
      version: 1,
      permission: 'editor',
      locationId: 'loc-shared'
    });
    const conflictError = new ApiError('Conflict', 412);
    const freshFromServer = buildReminder({
      id: 'rem-1',
      version: 3,
      notes: 'Changed by another client',
      permission: undefined,
      locationId: undefined
    });
    mockedUpdate.mockRejectedValue(conflictError);
    mockedGet.mockResolvedValue(freshFromServer);

    const harness = createLogHookHarness();
    seedSharedReminder(harness.queryClient, initial);

    const { result } = renderHook(() => useReminderMutations(), {
      wrapper: harness.wrapper
    });

    await act(async () => {
      await result.current
        .update(toReminderView(initial), { status: 'completed' })
        .catch(() => {});
    });

    const cached = harness.queryClient.getQueryData<
      InfiniteData<ReminderListPage>
    >(reminderKeys.lists(LOG_USER_ID));
    expect(cached?.pages[0]?.data[0]?.permission).toBe('editor');
    expect(cached?.pages[0]?.data[0]?.locationId).toBe('loc-shared');
  });

  it('invalidates shared location beds when update fails with 404', async () => {
    const initial = buildReminder({
      id: 'rem-1',
      version: 1,
      permission: 'editor',
      locationId: 'loc-shared'
    });
    const notFoundError = new ApiError('Not found', 404);
    mockedUpdate.mockRejectedValue(notFoundError);

    const harness = createLogHookHarness();
    seedSharedReminder(harness.queryClient, initial);
    const sharedBedsKey = [
      ...bedKeys.withCrops(LOG_USER_ID),
      { locationId: 'loc-shared' }
    ];
    harness.queryClient.setQueryData(sharedBedsKey, []);

    const { result } = renderHook(() => useReminderMutations(), {
      wrapper: harness.wrapper
    });

    await act(async () => {
      await result.current
        .update(toReminderView(initial), { status: 'completed' })
        .catch(() => {});
    });

    expect(
      harness.queryClient.getQueryState(sharedBedsKey)?.isInvalidated
    ).toBe(true);
  });
});
