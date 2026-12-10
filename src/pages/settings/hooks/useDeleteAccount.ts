import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

import { t } from '../../../i18n/core/t';
import { requestAccountDeletion } from '../../../services/users.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { ApiError } from '../../../shared/errors/ApiError';
import { classifyFailure } from '../../../shared/errors/classifyFailure';
import {
  reportUnexpectedError,
  shouldReportFailure,
  toUnexpectedErrorReport
} from '../../../shared/observability/reportUnexpectedError';
import { useReportedNavigate } from '../../../shared/observability/useReportedNavigate';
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
  const { logout } = useAuth();
  const navigate = useReportedNavigate('settings-delete-account');
  const { showToast } = useToast();
  const isRunningRef = useRef(false);

  const mutation = useMutation({
    mutationFn: requestAccountDeletion,
    gcTime: 0,
    retry: false,
    onSuccess: () => {
      logout();
      navigate('/', { replace: true });
      showToast({
        message: t('settings.delete_account.success_toast'),
        variant: 'success',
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
