import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

import { t } from '../../../i18n/core/t';
import { requestAccountDeletion } from '../../../services/users.service';
import {
  getStoredToken,
  isOtherSessionStored
} from '../../../shared/auth/session';
import { useAuth } from '../../../shared/auth/useAuth';
import { ApiError } from '../../../shared/errors/ApiError';
import { classifyFailure } from '../../../shared/errors/classifyFailure';
import {
  reportUnexpectedError,
  shouldReportFailure,
  toUnexpectedErrorReport
} from '../../../shared/observability/reportUnexpectedError';
import { useSettledNavigate } from '../../../shared/observability/useReportedNavigate';
import { TOAST_VARIANTS } from '../../../shared/toast/toastStore';
import { useToast } from '../../../shared/toast/useToast';

const UNAUTHORIZED_STATUS = 401;

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === UNAUTHORIZED_STATUS;
}

function reportDeletionFailure(error: unknown): void {
  if (isUnauthorized(error)) return;
  const kind = classifyFailure(error);
  if (shouldReportFailure(kind)) {
    reportUnexpectedError(toUnexpectedErrorReport(error, { kind }), error);
  }
}

export function useDeleteAccount() {
  const { clearSession } = useAuth();
  const navigate = useSettledNavigate('settings-delete-account');
  const { showToast } = useToast();
  const isRunningRef = useRef(false);

  const mutation = useMutation({
    mutationFn: requestAccountDeletion,
    gcTime: 0,
    retry: false,
    onMutate: getStoredToken,
    onSuccess: async (_response, _variables, deletedToken) => {
      if (isOtherSessionStored(deletedToken)) return;
      await navigate('/', { replace: true });
      if (isOtherSessionStored(deletedToken)) return;
      clearSession();
      showToast({
        message: t('settings.delete_account.success_toast'),
        variant: TOAST_VARIANTS.success,
        duration: 0
      });
    },
    onError: reportDeletionFailure,
    onSettled: () => {
      isRunningRef.current = false;
    }
  });

  const { mutate, reset } = mutation;
  const deleteAccount = useCallback(() => {
    if (isRunningRef.current) return;
    isRunningRef.current = true;
    mutate();
  }, [mutate]);

  const showError = mutation.isError && !isUnauthorized(mutation.error);

  return {
    isDeleting: mutation.isPending,
    deleteAccount,
    showError,
    resetError: reset
  };
}
