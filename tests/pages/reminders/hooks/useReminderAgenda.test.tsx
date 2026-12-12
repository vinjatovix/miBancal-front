import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useReminderAgenda } from '../../../../src/pages/reminders/hooks/useReminderAgenda';
import type { AgendaFilters } from '../../../../src/pages/reminders/utils/agendaFilters';
import { getReminderPage } from '../../../../src/services/reminders.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildReminder,
  REMINDER_BED_ID,
  reminderId
} from '../../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../../fixtures/reminders/buildReminderPage';
import { createReminderHookHarness } from '../reminderHookHarness';

vi.mock('../../../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn()
}));

const mockedGetReminderPage = vi.mocked(getReminderPage);
const TODAY = '2026-12-09';

function renderAgenda(initialFilters: AgendaFilters | undefined) {
  const harness = createReminderHookHarness();
  return renderHook(
    ({ filters }: { filters: AgendaFilters | undefined }) =>
      useReminderAgenda(filters, TODAY),
    { wrapper: harness.wrapper, initialProps: { filters: initialFilters } }
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  clearStoredToken();
  setStoredToken(VALID_TEST_TOKEN);
});

describe('useReminderAgenda', () => {
  it('requests the first page with the mapped filters', async () => {
    mockedGetReminderPage.mockResolvedValue(buildReminderPage([]));

    const { result } = renderAgenda({
      status: 'all',
      type: 'watering',
      bedId: REMINDER_BED_ID
    });

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(mockedGetReminderPage).toHaveBeenCalledWith({
      type: 'watering',
      bedId: REMINDER_BED_ID,
      page: 1,
      limit: 50
    });
  });

  it('does not request anything while the filters are not ready', () => {
    const { result } = renderAgenda(undefined);

    expect(mockedGetReminderPage).not.toHaveBeenCalled();
    expect(result.current.groups).toEqual([]);
  });

  it('returns views and groups computed with today', async () => {
    mockedGetReminderPage.mockResolvedValue(
      buildReminderPage([
        buildReminder({ id: reminderId(1), scheduledDate: '2026-12-08' }),
        buildReminder({ id: reminderId(2), scheduledDate: TODAY })
      ])
    );

    const { result } = renderAgenda({ status: 'pending' });

    await waitFor(() => expect(result.current.groups).toHaveLength(2));
    expect(result.current.views.map((view) => view.id)).toEqual([
      reminderId(1),
      reminderId(2)
    ]);
    expect(result.current.groups.map((group) => group.kind)).toEqual([
      'overdue',
      'today'
    ]);
  });

  it('loads the next page while there are pages left and drops repeated ids', async () => {
    mockedGetReminderPage
      .mockResolvedValueOnce(
        buildReminderPage(
          [
            buildReminder({ id: reminderId(1) }),
            buildReminder({ id: reminderId(2) })
          ],
          { page: 1, totalPages: 2, totalItems: 3 }
        )
      )
      .mockResolvedValueOnce(
        buildReminderPage(
          [
            buildReminder({ id: reminderId(2) }),
            buildReminder({ id: reminderId(3) })
          ],
          { page: 2, totalPages: 2, totalItems: 3 }
        )
      );

    const { result } = renderAgenda({ status: 'pending' });

    await waitFor(() => expect(result.current.query.hasNextPage).toBe(true));
    await act(async () => {
      await result.current.query.fetchNextPage();
    });

    expect(mockedGetReminderPage).toHaveBeenLastCalledWith({
      status: 'pending',
      page: 2,
      limit: 50
    });
    await waitFor(() => expect(result.current.query.hasNextPage).toBe(false));
    expect(result.current.views.map((view) => view.id)).toEqual([
      reminderId(1),
      reminderId(2),
      reminderId(3)
    ]);
  });

  it('starts again at page 1 when the filters change', async () => {
    mockedGetReminderPage.mockResolvedValue(
      buildReminderPage([], { page: 1, totalPages: 1 })
    );
    const { result, rerender } = renderAgenda({ status: 'pending' });
    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));

    rerender({ filters: { status: 'completed' } });

    await waitFor(() =>
      expect(mockedGetReminderPage).toHaveBeenLastCalledWith({
        status: 'completed',
        page: 1,
        limit: 50
      })
    );
  });

  it('exposes the loading and error states', async () => {
    mockedGetReminderPage.mockRejectedValue(new Error('offline'));

    const { result } = renderAgenda({ status: 'pending' });

    expect(result.current.query.isLoading).toBe(true);
    await waitFor(() => expect(result.current.query.isError).toBe(true));
  });
});
