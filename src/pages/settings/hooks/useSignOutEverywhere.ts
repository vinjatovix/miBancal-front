import {
  useIsMutating,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { useCallback } from 'react';

import { t } from '../../../i18n/core/t';
import * as authService from '../../../services/auth.service';
import {
  getStoredToken,
  isOtherSessionStored
} from '../../../shared/auth/session';
import { useAuth } from '../../../shared/auth/useAuth';
import { isConflictError } from '../../../shared/errors/isConflictError';
import { isUnauthorizedError } from '../../../shared/errors/isUnauthorizedError';
import { reportFailure } from '../../../shared/observability/reportFailure';
import { useSettledNavigate } from '../../../shared/observability/useReportedNavigate';
import { TOAST_VARIANTS } from '../../../shared/toast/toastStore';
import { useToastActions } from '../../../shared/toast/useToast';

export const SIGN_OUT_EVERYWHERE_FAILURES = {
  nothingClosed: 'nothingClosed',
  unconfirmed: 'unconfirmed'
} as const;

export type SignOutEverywhereFailure =
  (typeof SIGN_OUT_EVERYWHERE_FAILURES)[keyof typeof SIGN_OUT_EVERYWHERE_FAILURES];

const SIGN_OUT_EVERYWHERE_KEY = ['sign-out-everywhere'] as const;

function resolveFailure(error: unknown): SignOutEverywhereFailure | null {
  if (isUnauthorizedError(error)) return null;
  return isConflictError(error)
    ? SIGN_OUT_EVERYWHERE_FAILURES.nothingClosed
    : SIGN_OUT_EVERYWHERE_FAILURES.unconfirmed;
}

export function useSignOutEverywhere() {
  const { clearSession } = useAuth();
  const navigate = useSettledNavigate('settings-sign-out-everywhere');
  const { showSuccessToast, showToast } = useToastActions();
  const queryClient = useQueryClient();
  const isSigningOut =
    useIsMutating({ mutationKey: SIGN_OUT_EVERYWHERE_KEY }) > 0;

  const mutation = useMutation({
    mutationKey: SIGN_OUT_EVERYWHERE_KEY,
    mutationFn: authService.logoutAll,
    gcTime: 0,
    retry: false,
    onMutate: getStoredToken,
    onSuccess: async (_response, _variables, closedToken) => {
      if (isOtherSessionStored(closedToken)) return;
      await clearSession(() => navigate('/', { replace: true }));
      if (isOtherSessionStored(closedToken)) return;
      showSuccessToast(t('settings.sign_out_all.success'));
    },
    onError: (error, _variables, sessionToken) => {
      if (resolveFailure(error) === SIGN_OUT_EVERYWHERE_FAILURES.unconfirmed) {
        reportFailure(error);
      }
      if (!isUnauthorizedError(error)) return;
      if (isOtherSessionStored(sessionToken ?? null)) return;
      showToast({
        message: t('settings.sign_out_all.rejected'),
        variant: TOAST_VARIANTS.info,
        duration: 0
      });
    }
  });

  const { mutate } = mutation;
  const signOutEverywhere = useCallback(() => {
    const isRunning =
      queryClient.isMutating({ mutationKey: SIGN_OUT_EVERYWHERE_KEY }) > 0;
    if (!isRunning) mutate();
  }, [mutate, queryClient]);

  return {
    isSigningOut,
    signOutEverywhere,
    failure: mutation.isError ? resolveFailure(mutation.error) : null
  };
}
