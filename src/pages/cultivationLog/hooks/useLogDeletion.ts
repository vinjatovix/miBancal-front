import { skipToken, useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { t } from '../../../i18n/core/t';
import { getLogDeletionPreview } from '../../../services/cultivationLog.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { ApiError } from '../../../shared/errors/ApiError';
import { useToastActions } from '../../../shared/toast/useToast';
import { cultivationLogKeys } from '../../../shared/reactQuery/cultivationLogKeys';
import type { LogDeletionPreview } from '../../../types/CultivationLog/CultivationLogEntry';
import type { Reminder } from '../../../types/Reminder/Reminder';
import { isConflictError } from '../utils/cultivationLogWriteErrors';
import type { LogEntryView } from '../utils/logEntryView';
import {
  REMOVE_OUTCOMES,
  useCultivationLogMutations
} from './useCultivationLogMutations';

export const DELETION_CHECKS = {
  checking: 'checking',
  ready: 'ready',
  failed: 'failed'
} as const;

export type DeletionCheck =
  | { readonly status: typeof DELETION_CHECKS.checking }
  | {
      readonly status: typeof DELETION_CHECKS.ready;
      readonly reopenable: readonly Reminder[];
    }
  | {
      readonly status: typeof DELETION_CHECKS.failed;
      readonly error: unknown;
      readonly retry: () => void;
    };

const NOTHING_TO_REOPEN: LogDeletionPreview = { reopenableReminders: [] };
const ANSWERED_BY_THE_DELETION: ReadonlySet<number> = new Set([403, 404]);

async function readPreview(id: string): Promise<LogDeletionPreview> {
  try {
    return await getLogDeletionPreview(id);
  } catch (error) {
    if (error instanceof ApiError && ANSWERED_BY_THE_DELETION.has(error.status))
      return NOTHING_TO_REOPEN;
    throw error;
  }
}

function deletedText(reopensReminders: boolean): string {
  return t(
    reopensReminders
      ? 'cultivationLog.toast.deletedAndReopened'
      : 'cultivationLog.toast.deleted'
  );
}

function deletionCheck(
  preview: LogDeletionPreview | undefined,
  isFetching: boolean,
  error: unknown,
  retry: () => void
): DeletionCheck {
  if (isFetching) return { status: DELETION_CHECKS.checking };
  if (error) return { status: DELETION_CHECKS.failed, error, retry };
  return {
    status: DELETION_CHECKS.ready,
    reopenable: preview?.reopenableReminders ?? []
  };
}

export interface LogDeletion {
  readonly pending: LogEntryView | null;
  readonly check: DeletionCheck;
  readonly isDeleting: boolean;
  readonly ask: (view: LogEntryView) => void;
  readonly cancel: () => void;
  readonly confirm: (reopensReminders: boolean) => Promise<void>;
}

export function useLogDeletion(onDeleted: () => void): LogDeletion {
  const { remove } = useCultivationLogMutations();
  const { showToast, showSuccessToast } = useToastActions();
  const [pending, setPending] = useState<LogEntryView | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { user } = useAuth();
  const {
    data: preview,
    error: previewError,
    isFetching,
    refetch
  } = useQuery({
    queryKey: cultivationLogKeys.deletionPreview(user?.id ?? '', pending?.id),
    queryFn: pending ? () => readPreview(pending.id) : skipToken,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false
  });
  const checkAgain = useCallback(() => void refetch(), [refetch]);

  const cancel = useCallback(() => setPending(null), []);

  const confirm = useCallback(
    async (reopensReminders: boolean) => {
      if (!pending) return;
      setIsDeleting(true);
      try {
        const outcome = await remove({ ...pending, reopensReminders });
        setPending(null);
        if (outcome === REMOVE_OUTCOMES.deleted) {
          showSuccessToast(deletedText(reopensReminders));
        } else {
          showToast({
            message: t('cultivationLog.toast.alreadyDeleted'),
            variant: 'info'
          });
        }
        onDeleted();
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) {
          setPending(null);
          showToast({
            message: t('cultivationLog.toast.deleteForbidden'),
            variant: 'error'
          });
          return;
        }
        showToast({
          message: t(
            isConflictError(error)
              ? 'cultivationLog.toast.deleteConflict'
              : 'cultivationLog.toast.deleteError'
          ),
          variant: 'error'
        });
        checkAgain();
      } finally {
        setIsDeleting(false);
      }
    },
    [pending, remove, showSuccessToast, showToast, onDeleted, checkAgain]
  );

  const check = deletionCheck(preview, isFetching, previewError, checkAgain);

  return { pending, check, isDeleting, ask: setPending, cancel, confirm };
}
