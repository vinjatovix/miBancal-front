import { useCallback, useState } from 'react';

import { t } from '../../../i18n/core/t';
import { ApiError } from '../../../shared/errors/ApiError';
import { useToastActions } from '../../../shared/toast/useToast';
import { isConflictError } from '../utils/cultivationLogWriteErrors';
import type { LogEntryView } from '../utils/logEntryView';
import {
  REMOVE_OUTCOMES,
  useCultivationLogMutations
} from './useCultivationLogMutations';

export interface LogDeletion {
  readonly pending: LogEntryView | null;
  readonly isDeleting: boolean;
  readonly ask: (view: LogEntryView) => void;
  readonly cancel: () => void;
  readonly confirm: () => Promise<void>;
}

export function useLogDeletion(onDeleted: () => void): LogDeletion {
  const { remove } = useCultivationLogMutations();
  const { showToast, showSuccessToast } = useToastActions();
  const [pending, setPending] = useState<LogEntryView | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const cancel = useCallback(() => setPending(null), []);

  const confirm = useCallback(async () => {
    if (!pending) return;
    setIsDeleting(true);
    try {
      const outcome = await remove(pending);
      setPending(null);
      if (outcome === REMOVE_OUTCOMES.deleted) {
        showSuccessToast(t('cultivationLog.toast.deleted'));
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
    } finally {
      setIsDeleting(false);
    }
  }, [pending, remove, showSuccessToast, showToast, onDeleted]);

  return { pending, isDeleting, ask: setPending, cancel, confirm };
}
