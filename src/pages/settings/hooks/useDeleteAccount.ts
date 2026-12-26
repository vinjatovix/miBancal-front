import {
  useIsMutating,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { useCallback } from 'react';

import { t } from '../../../i18n/core/t';
import { requestAccountDeletion } from '../../../services/users.service';
import {
  getStoredToken,
  isOtherSessionStored
} from '../../../shared/auth/session';
import { useAuth } from '../../../shared/auth/useAuth';
import { reportFailure } from '../../../shared/observability/reportFailure';
import { useSettledNavigate } from '../../../shared/observability/useReportedNavigate';
import { TOAST_VARIANTS } from '../../../shared/toast/toastStore';
import { useToast } from '../../../shared/toast/useToast';
import {
  DELETION_FAILURES,
  mayHaveRegisteredDeletion,
  resolveDeletionFailure
} from '../utils/deletionFailure';
import {
  forgetUnconfirmedDeletion,
  rememberUnconfirmedDeletion
} from '../utils/unconfirmedDeletion';

const ACCOUNT_DELETION_KEY = ['account-deletion'] as const;

function handleDeletionFailure(
  error: unknown,
  sessionToken: string | null
): void {
  const failure = resolveDeletionFailure(error);
  if (failure === DELETION_FAILURES.notRegistered) forgetUnconfirmedDeletion();
  if (failure === DELETION_FAILURES.unconfirmed) reportFailure(error);
  if (mayHaveRegisteredDeletion(error)) {
    rememberUnconfirmedDeletion(sessionToken);
  }
}

export function useDeleteAccount() {
  const { clearSession } = useAuth();
  const navigate = useSettledNavigate('settings-delete-account');
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isDeleting = useIsMutating({ mutationKey: ACCOUNT_DELETION_KEY }) > 0;

  const mutation = useMutation({
    mutationKey: ACCOUNT_DELETION_KEY,
    mutationFn: requestAccountDeletion,
    gcTime: 0,
    retry: false,
    onMutate: getStoredToken,
    onSuccess: async (_response, _variables, deletedToken) => {
      forgetUnconfirmedDeletion();
      if (isOtherSessionStored(deletedToken)) return;
      await clearSession(() => navigate('/', { replace: true }));
      if (isOtherSessionStored(deletedToken)) return;
      showToast({
        message: t('settings.delete_account.success_toast'),
        variant: TOAST_VARIANTS.success,
        duration: 0
      });
    },
    onError: (error, _variables, sessionToken) =>
      handleDeletionFailure(error, sessionToken ?? null)
  });

  const { mutate, reset } = mutation;
  const deleteAccount = useCallback(() => {
    const isRunning =
      queryClient.isMutating({ mutationKey: ACCOUNT_DELETION_KEY }) > 0;
    if (!isRunning) mutate();
  }, [mutate, queryClient]);

  return {
    isDeleting,
    deleteAccount,
    failure: mutation.isError ? resolveDeletionFailure(mutation.error) : null,
    resetError: reset
  };
}
