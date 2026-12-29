import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  processedSyncTokens,
  useReminderAgenda,
  type UseReminderAgendaOptions
} from '../../../../src/pages/reminders/hooks/useReminderAgenda';
import type { AgendaFilters } from '../../../../src/pages/reminders/utils/agendaFilters';
import { AGENDA_POLLING_INTERVAL_MS } from '../../../../src/pages/reminders/utils/agendaPolling';
import { getReminderPage } from '../../../../src/services/reminders.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildReminder,
  reminderId
} from '../../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../../fixtures/reminders/buildReminderPage';
import { createReminderHookHarness } from '../reminderHookHarness';

vi.mock('../../../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn()
}));

const mockedGetReminderPage = vi.mocked(getReminderPage);
const TODAY = '2026-12-09';

function renderAgenda(
  initialFilters: AgendaFilters | undefined,
  initialOptions?: UseReminderAgendaOptions,
  harness = createReminderHookHarness()
) {
  return renderHook(
    ({
      filters,
      options
    }: {
      filters: AgendaFilters | undefined;
      options?: UseReminderAgendaOptions;
    }) => useReminderAgenda(filters, TODAY, undefined, options),
    {
      wrapper: harness.wrapper,
      initialProps: { filters: initialFilters, options: initialOptions }
    }
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  processedSyncTokens.clear();
  clearStoredToken();
  setStoredToken(VALID_TEST_TOKEN);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useReminderAgenda polling refresh', () => {
  it('stops polling immediately when changes arrive on the first query', async () => {
    const reminderA = buildReminder({
      id: reminderId(1),
      status: 'pending',
      scheduledDate: TODAY
    });
    mockedGetReminderPage.mockResolvedValue(buildReminderPage([reminderA]));

    const { result } = renderAgenda(
      { status: 'pending' },
      {
        syncToken: 'token-initial',
        referenceReminders: []
      }
    );

    await waitFor(() => expect(result.current.views).toHaveLength(1));
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS * 2);
    });

    expect(mockedGetReminderPage).toHaveBeenCalledTimes(1);
  });

  it('stops polling on the third query when changes arrive after two identical attempts', async () => {
    const initialReminder = buildReminder({
      id: reminderId(1),
      status: 'pending',
      scheduledDate: TODAY
    });
    const completedReminder = buildReminder({
      id: reminderId(1),
      status: 'completed',
      scheduledDate: TODAY
    });
    const reference = [
      {
        id: initialReminder.id,
        status: initialReminder.status,
        scheduledDate: initialReminder.scheduledDate
      }
    ];

    mockedGetReminderPage
      .mockResolvedValueOnce(buildReminderPage([initialReminder]))
      .mockResolvedValueOnce(buildReminderPage([initialReminder]))
      .mockResolvedValueOnce(buildReminderPage([completedReminder]));

    const { result } = renderAgenda(
      { status: 'all' },
      {
        syncToken: 'token-late',
        referenceReminders: reference
      }
    );

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS);
    });
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS);
    });
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(3);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS * 2);
    });
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(3);
    expect(result.current.views[0]?.status).toBe('completed');
  });

  it('stops polling peacefully without error after reaching five attempts with no changes', async () => {
    const unchangedReminder = buildReminder({
      id: reminderId(1),
      status: 'pending',
      scheduledDate: TODAY
    });
    const reference = [
      {
        id: unchangedReminder.id,
        status: unchangedReminder.status,
        scheduledDate: unchangedReminder.scheduledDate
      }
    ];

    mockedGetReminderPage.mockResolvedValue(
      buildReminderPage([unchangedReminder])
    );

    const { result } = renderAgenda(
      { status: 'pending' },
      {
        syncToken: 'token-timeout',
        referenceReminders: reference
      }
    );

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS * 4);
    });
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(5);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS * 2);
    });
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(5);
    expect(result.current.query.isError).toBe(false);
  });

  it('restarts polling window and attempt counter when a new sync token arrives for successive actions', async () => {
    const reminderA = buildReminder({
      id: reminderId(1),
      status: 'pending',
      scheduledDate: TODAY
    });
    const reminderB = buildReminder({
      id: reminderId(2),
      status: 'pending',
      scheduledDate: TODAY
    });

    mockedGetReminderPage.mockResolvedValue(buildReminderPage([reminderA]));

    const { result, rerender } = renderAgenda(
      { status: 'pending' },
      {
        syncToken: 'token-first-action',
        referenceReminders: [
          {
            id: reminderA.id,
            status: reminderA.status,
            scheduledDate: reminderA.scheduledDate
          }
        ]
      }
    );

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS);
    });
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(2);

    mockedGetReminderPage.mockResolvedValue(
      buildReminderPage([reminderA, reminderB])
    );

    rerender({
      filters: { status: 'pending' },
      options: {
        syncToken: 'token-second-action',
        referenceReminders: [
          {
            id: reminderA.id,
            status: reminderA.status,
            scheduledDate: reminderA.scheduledDate
          }
        ]
      }
    });

    await waitFor(() => expect(result.current.views).toHaveLength(2));
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(3);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS * 2);
    });

    expect(mockedGetReminderPage).toHaveBeenCalledTimes(3);
    expect(result.current.views).toHaveLength(2);
  });

  it('cancels polling on unmount and does not reactivate when remounting with the same sync token', async () => {
    const reminderA = buildReminder({
      id: reminderId(1),
      status: 'pending',
      scheduledDate: TODAY
    });
    const reference = [
      {
        id: reminderA.id,
        status: reminderA.status,
        scheduledDate: reminderA.scheduledDate
      }
    ];

    mockedGetReminderPage.mockResolvedValue(buildReminderPage([reminderA]));
    const harness = createReminderHookHarness();

    const { result, unmount } = renderAgenda(
      { status: 'pending' },
      {
        syncToken: 'token-unmount',
        referenceReminders: reference
      },
      harness
    );

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(1);

    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS * 3);
    });
    expect(mockedGetReminderPage).toHaveBeenCalledTimes(1);

    const remounted = renderAgenda(
      { status: 'pending' },
      {
        syncToken: 'token-unmount',
        referenceReminders: reference
      },
      harness
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AGENDA_POLLING_INTERVAL_MS * 3);
    });

    expect(mockedGetReminderPage).toHaveBeenCalledTimes(1);
    expect(remounted.result.current.views).toHaveLength(1);
  });
});
