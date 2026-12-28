import { QueryClient, type InfiniteData } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useReminderMutations } from '../../../../src/pages/reminders/hooks/useReminderMutations';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import {
  createReminder,
  deleteReminder,
  getReminder,
  updateReminder
} from '../../../../src/services/reminders.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import {
  reminderKeys,
  reminderMutationKeys
} from '../../../../src/shared/reactQuery/reminderKeys';
import type { ReminderListPage } from '../../../../src/types/Reminder/Reminder';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildCreateReminderRequest } from '../../../fixtures/reminders/buildCreateReminderRequest';
import {
  buildReminder,
  REMINDER_USER_ID
} from '../../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../../fixtures/reminders/buildReminderPage';
import { createReminderHookHarness } from '../reminderHookHarness';

vi.mock('../../../../src/services/reminders.service', () => ({
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn(),
  getReminder: vi.fn()
}));

const mockedCreate = vi.mocked(createReminder);
const mockedUpdate = vi.mocked(updateReminder);
const mockedDelete = vi.mocked(deleteReminder);
const mockedGetReminder = vi.mocked(getReminder);
const LIST_KEY = reminderKeys.list(REMINDER_USER_ID, { status: 'pending' });
const OTHER_KEY = ['beds', REMINDER_USER_ID];

function setUp() {
  const harness = createReminderHookHarness(
    '/journal',
    new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } }
    })
  );
  harness.queryClient.setQueryData<InfiniteData<ReminderListPage>>(LIST_KEY, {
    pages: [buildReminderPage([buildReminder()])],
    pageParams: [1]
  });
  harness.queryClient.setQueryData(OTHER_KEY, ['bed']);
  const invalidate = vi.spyOn(harness.queryClient, 'invalidateQueries');
  const hook = renderHook(() => useReminderMutations(), {
    wrapper: harness.wrapper
  });
  return { ...harness, invalidate, hook };
}

function mutationsOf(queryClient: ReturnType<typeof setUp>['queryClient']) {
  return queryClient.getMutationCache().getAll();
}

beforeEach(() => {
  vi.clearAllMocks();
  clearStoredToken();
  setStoredToken(VALID_TEST_TOKEN);
});

describe('useReminderMutations create', () => {
  it('sends the given id and invalidates only the lists', async () => {
    const request = buildCreateReminderRequest();
    mockedCreate.mockResolvedValue(buildReminder({ id: request.id }));
    const { hook, invalidate, queryClient } = setUp();

    await act(async () => {
      await hook.result.current.create(request);
    });

    expect(mockedCreate).toHaveBeenCalledWith(request);
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: reminderKeys.lists(REMINDER_USER_ID)
    });
    const [mutation] = mutationsOf(queryClient);
    expect(mutation?.options.mutationKey).toEqual(reminderMutationKeys.all);
    expect(mutation?.state.variables).toMatchObject({ id: request.id });
  });

  it('rethrows the error to the caller', async () => {
    mockedCreate.mockRejectedValue(new Error('offline'));
    const { hook, invalidate } = setUp();

    await expect(
      act(() => hook.result.current.create(buildCreateReminderRequest()))
    ).rejects.toThrow('offline');
    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe('useReminderMutations update', () => {
  it('replaces the server body in the cached lists and invalidates them', async () => {
    const view = toReminderView(buildReminder());
    const saved = buildReminder({ scheduledDate: '2026-12-12', version: 1 });
    mockedUpdate.mockResolvedValue(saved);
    const { hook, invalidate, queryClient } = setUp();

    await act(async () => {
      await hook.result.current.update(view, { scheduledDate: '2026-12-12' });
    });

    expect(mockedUpdate).toHaveBeenCalledWith(view.source, {
      scheduledDate: '2026-12-12'
    });
    expect(
      queryClient.getQueryData<InfiniteData<ReminderListPage>>(LIST_KEY)
        ?.pages[0]?.data
    ).toEqual([{ ...saved, permission: 'owner' }]);
    expect(queryClient.getQueryData(OTHER_KEY)).toEqual(['bed']);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: reminderKeys.lists(REMINDER_USER_ID)
    });
    const [mutation] = mutationsOf(queryClient);
    expect(mutation?.options.mutationKey).toEqual(reminderMutationKeys.all);
    expect(mutation?.state.variables).toMatchObject({ id: view.id });
  });

  it('rethrows the error to the caller', async () => {
    mockedUpdate.mockRejectedValue(new Error('conflict'));
    const { hook } = setUp();

    await expect(
      act(() =>
        hook.result.current.update(toReminderView(buildReminder()), {
          notes: null
        })
      )
    ).rejects.toThrow('conflict');
    expect(mockedUpdate).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['complete', { status: 'completed' as const }],
    ['dismiss without reason', { status: 'dismissed' as const }],
    [
      'dismiss with reason',
      { status: 'dismissed' as const, dismissedReason: 'Ya no aplica' }
    ],
    ['reopen', { status: 'pending' as const }]
  ])('sends exact PATCH body for %s', async (_label, patch) => {
    const view = toReminderView(buildReminder());
    const saved = buildReminder({ ...patch, version: 2 });
    mockedUpdate.mockResolvedValue(saved);
    const { hook } = setUp();

    await act(async () => {
      await hook.result.current.update(view, patch);
    });

    expect(mockedUpdate).toHaveBeenCalledWith(view.source, patch);
  });
});

describe('useReminderMutations remove', () => {
  it('calls deleteReminder, removes the item from cached pages and invalidates the lists', async () => {
    const reminder = buildReminder();
    const view = toReminderView(reminder);
    mockedDelete.mockResolvedValue(undefined);
    const { hook, invalidate, queryClient } = setUp();

    await act(async () => {
      await hook.result.current.remove(view);
    });

    expect(mockedDelete).toHaveBeenCalledWith(view.source);
    expect(
      queryClient.getQueryData<InfiniteData<ReminderListPage>>(LIST_KEY)
        ?.pages[0]?.data
    ).toEqual([]);
    expect(queryClient.getQueryData(OTHER_KEY)).toEqual(['bed']);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: reminderKeys.lists(REMINDER_USER_ID)
    });
    const [mutation] = mutationsOf(queryClient);
    expect(mutation?.options.mutationKey).toEqual(reminderMutationKeys.all);
    expect(mutation?.state.variables).toMatchObject({ id: view.id });
  });

  it('rethrows the error to the caller', async () => {
    mockedDelete.mockRejectedValue(new Error('network'));
    const { hook } = setUp();

    await expect(
      act(() => hook.result.current.remove(toReminderView(buildReminder())))
    ).rejects.toThrow('network');
  });
});

describe('useReminderMutations error handling', () => {
  it('reloads reminder and updates cache without invalidating lists on update 412', async () => {
    const reminder = buildReminder({ version: 1 });
    const view = toReminderView(reminder);
    const freshReminder = buildReminder({ version: 2, notes: 'Actualizado' });
    mockedUpdate.mockRejectedValue(new PreconditionFailedError());
    mockedGetReminder.mockResolvedValue(freshReminder);
    const { hook, invalidate, queryClient } = setUp();

    await expect(
      act(() => hook.result.current.update(view, { notes: 'Intento' }))
    ).rejects.toThrow(PreconditionFailedError);

    expect(mockedGetReminder).toHaveBeenCalledWith(view.id);
    expect(
      queryClient.getQueryData<InfiniteData<ReminderListPage>>(LIST_KEY)
        ?.pages[0]?.data
    ).toEqual([{ ...freshReminder, permission: 'owner' }]);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('evicts reminder from cached pages and invalidates lists on update 404', async () => {
    const reminder = buildReminder();
    const view = toReminderView(reminder);
    mockedUpdate.mockRejectedValue(new ApiError('Not Found', 404));
    const { hook, invalidate, queryClient } = setUp();

    await expect(
      act(() => hook.result.current.update(view, { notes: 'Intento' }))
    ).rejects.toThrow(ApiError);

    expect(
      queryClient.getQueryData<InfiniteData<ReminderListPage>>(LIST_KEY)
        ?.pages[0]?.data
    ).toEqual([]);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: reminderKeys.lists(REMINDER_USER_ID)
    });
  });

  it('reloads reminder and updates cache without invalidating lists on remove 412', async () => {
    const reminder = buildReminder({ version: 1 });
    const view = toReminderView(reminder);
    const freshReminder = buildReminder({ version: 2 });
    mockedDelete.mockRejectedValue(new PreconditionFailedError());
    mockedGetReminder.mockResolvedValue(freshReminder);
    const { hook, invalidate, queryClient } = setUp();

    await expect(act(() => hook.result.current.remove(view))).rejects.toThrow(
      PreconditionFailedError
    );

    expect(mockedGetReminder).toHaveBeenCalledWith(view.id);
    expect(
      queryClient.getQueryData<InfiniteData<ReminderListPage>>(LIST_KEY)
        ?.pages[0]?.data
    ).toEqual([{ ...freshReminder, permission: 'owner' }]);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('evicts reminder and invalidates lists on remove 404', async () => {
    const reminder = buildReminder();
    const view = toReminderView(reminder);
    mockedDelete.mockRejectedValue(new ApiError('Not Found', 404));
    const { hook, invalidate, queryClient } = setUp();

    await expect(act(() => hook.result.current.remove(view))).rejects.toThrow(
      ApiError
    );

    expect(
      queryClient.getQueryData<InfiniteData<ReminderListPage>>(LIST_KEY)
        ?.pages[0]?.data
    ).toEqual([]);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: reminderKeys.lists(REMINDER_USER_ID)
    });
  });

  it('rejects create 409 duplicateId with the original error', async () => {
    const request = buildCreateReminderRequest();
    mockedCreate.mockRejectedValue(new ApiError('Conflict', 409));
    const { hook } = setUp();

    await expect(
      act(() => hook.result.current.create(request))
    ).rejects.toThrow(ApiError);
  });
});
