import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import { useLogDeletion } from '../../../../src/pages/cultivationLog/hooks/useLogDeletion';
import type { LogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { NAME_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import {
  deleteCultivationLogEntry,
  getLogDeletionPreview
} from '../../../../src/services/cultivationLog.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { useToastActions } from '../../../../src/shared/toast/useToast';
import { LOG_TYPES } from '../../../../src/types/CultivationLog/cultivationLogValues';
import {
  createLogHookHarness,
  signInLogUser
} from '../cultivationLogHookHarness';

vi.mock('../../../../src/services/cultivationLog.service', () => ({
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn(),
  recordCultivationLogEntry: vi.fn(),
  getCultivationLogEntry: vi.fn()
}));

vi.mock('../../../../src/shared/toast/useToast', () => ({
  useToastActions: vi.fn()
}));

const mockedDelete = vi.mocked(deleteCultivationLogEntry);
const mockedShowToast = vi.fn();
const mockedShowSuccessToast = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  vi.mocked(getLogDeletionPreview).mockResolvedValue({
    reopenableReminders: []
  });
  vi.mocked(useToastActions).mockReturnValue({
    showToast: mockedShowToast,
    showSuccessToast: mockedShowSuccessToast,
    showErrorToast: vi.fn(),
    dismissToast: vi.fn(),
    dismissAll: vi.fn()
  });
});

const ENTRY_VIEW: LogEntryView = {
  id: 'entry-1',
  date: '2026-12-09',
  type: 'watering',
  scope: 'bed',
  bed: {
    status: NAME_STATUSES.found,
    value: { name: 'Bancal A', isDeleted: false }
  },
  details: [],
  canDelete: true
};

describe('useLogDeletion', () => {
  it('closes dialog and shows specific message on 403', async () => {
    mockedDelete.mockRejectedValue(new ApiError('Forbidden', 403));
    const onDeleted = vi.fn();
    const { wrapper } = createLogHookHarness();

    const { result } = renderHook(() => useLogDeletion(onDeleted), { wrapper });

    act(() => result.current.ask(ENTRY_VIEW));
    expect(result.current.pending).toBe(ENTRY_VIEW);

    await act(async () => {
      await result.current.confirm(false);
    });

    expect(result.current.pending).toBeNull();
    expect(mockedShowToast).toHaveBeenCalledWith({
      message:
        'Solo puede borrar esta labor quien la anotó o la persona dueña del huerto.',
      variant: 'error'
    });
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('keeps dialog open on 500 error', async () => {
    mockedDelete.mockRejectedValue(new ApiError('Server Error', 500));
    const onDeleted = vi.fn();
    const { wrapper } = createLogHookHarness();

    const { result } = renderHook(() => useLogDeletion(onDeleted), { wrapper });

    act(() => result.current.ask(ENTRY_VIEW));
    expect(result.current.pending).toBe(ENTRY_VIEW);

    await act(async () => {
      await result.current.confirm(false);
    });

    expect(result.current.pending).toBe(ENTRY_VIEW);
    expect(mockedShowToast).toHaveBeenCalledWith({
      message: 'No hemos podido borrar la labor.',
      variant: 'error'
    });
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('keeps the dialog open after a conflict so the deletion can be repeated', async () => {
    mockedDelete
      .mockRejectedValueOnce(new ApiError('Conflict', 409))
      .mockResolvedValueOnce(undefined);
    const onDeleted = vi.fn();
    const sowing = { ...ENTRY_VIEW, type: LOG_TYPES.sowing };
    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useLogDeletion(onDeleted), { wrapper });
    act(() => result.current.ask(sowing));

    await act(async () => {
      await result.current.confirm(false);
    });

    expect(result.current.pending).toBe(sowing);
    expect(mockedShowToast).toHaveBeenCalledExactlyOnceWith({
      message:
        'La labor cambió mientras la borrabas y sigue en el cuaderno. Vuelve a borrarla.',
      variant: 'error'
    });
    expect(onDeleted).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.confirm(false);
    });

    expect(mockedDelete).toHaveBeenCalledTimes(2);
    expect(result.current.pending).toBeNull();
    expect(mockedShowSuccessToast).toHaveBeenCalledWith('Labor borrada.');
    expect(onDeleted).toHaveBeenCalledTimes(1);
  });
});
