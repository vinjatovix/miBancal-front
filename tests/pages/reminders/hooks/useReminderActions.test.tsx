import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import { useReminderActions } from '../../../../src/pages/reminders/hooks/useReminderActions';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import {
  completeReminder,
  getReminderCompletion
} from '../../../../src/services/reminderCompletion.service';
import {
  deleteReminder,
  updateReminder
} from '../../../../src/services/reminders.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { useToastActions } from '../../../../src/shared/toast/useToast';
import { buildReminder } from '../../../fixtures/reminders/buildReminder';
import {
  createLogHookHarness,
  signInLogUser
} from '../../cultivationLog/cultivationLogHookHarness';

vi.mock('../../../../src/services/reminders.service', () => ({
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn(),
  getReminder: vi.fn()
}));

vi.mock('../../../../src/services/reminderCompletion.service', () => ({
  completeReminder: vi.fn(),
  correctReminderCompletion: vi.fn(),
  getReminderCompletion: vi.fn(),
  undoReminderCompletion: vi.fn()
}));

vi.mock('../../../../src/shared/toast/useToast', () => ({
  useToastActions: vi.fn()
}));

const UPDATE_REFUSED =
  'No puedes cambiar este recordatorio: alguna de sus plantas está en un huerto que no se comparte contigo.';

const mockedDelete = vi.mocked(deleteReminder);
const mockedShowErrorToast = vi.fn();
const mockedShowSuccessToast = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  vi.mocked(useToastActions).mockReturnValue({
    showErrorToast: mockedShowErrorToast,
    showSuccessToast: mockedShowSuccessToast,
    showToast: vi.fn(),
    dismissToast: vi.fn(),
    dismissAll: vi.fn()
  });
});

describe('useReminderActions', () => {
  it('shows specific forbidden error message when delete fails with 403', async () => {
    mockedDelete.mockRejectedValue(new ApiError('Forbidden', 403));
    const open = vi.fn();
    const { wrapper } = createLogHookHarness();

    const { result } = renderHook(() => useReminderActions(open), { wrapper });

    const view = toReminderView(buildReminder({ id: 'rem-forbidden' }));
    const opener = document.createElement('button');

    act(() => result.current.handleAction('delete', view, opener));
    expect(result.current.deleteTarget?.view.id).toBe('rem-forbidden');

    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(mockedShowErrorToast).toHaveBeenCalledWith(
      'No puedes borrar este recordatorio: lo creó otra persona o alguna de sus plantas está en un huerto que no se comparte contigo.'
    );
    expect(result.current.deleteTarget).toBeNull();
  });

  it.each(['complete', 'reopen'] as const)(
    'explains the refusal without talking about deleting when it cannot %s',
    async (action) => {
      const refusal = new ApiError('Forbidden', 403);
      vi.mocked(updateReminder).mockRejectedValue(refusal);
      vi.mocked(completeReminder).mockRejectedValue(refusal);
      vi.mocked(getReminderCompletion).mockResolvedValue({
        undo: 'notRecorded',
        entries: []
      });
      const { wrapper } = createLogHookHarness();
      const { result } = renderHook(() => useReminderActions(vi.fn()), {
        wrapper
      });

      act(() =>
        result.current.handleAction(
          action,
          toReminderView(buildReminder()),
          document.createElement('button')
        )
      );

      await waitFor(() =>
        expect(mockedShowErrorToast).toHaveBeenCalledExactlyOnceWith(
          UPDATE_REFUSED
        )
      );
    }
  );

  it('explains the refusal without talking about deleting when it cannot dismiss', async () => {
    vi.mocked(updateReminder).mockRejectedValue(new ApiError('Forbidden', 403));
    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useReminderActions(vi.fn()), {
      wrapper
    });

    act(() =>
      result.current.handleAction(
        'dismiss',
        toReminderView(buildReminder()),
        document.createElement('button')
      )
    );
    await act(() => result.current.confirmDismiss(undefined));

    expect(mockedShowErrorToast).toHaveBeenCalledExactlyOnceWith(
      UPDATE_REFUSED
    );
  });
});
