import { useCallback, useRef, useState } from 'react';

import * as authService from '../../services/auth.service';
import { reportRejection } from '../observability/reportRejection';
import { getStoredToken, isOtherSessionStored } from './session';

type LeavePage = () => Promise<void>;

async function requestLogout(token: string | null): Promise<void> {
  if (token === null) return;
  try {
    await authService.logout();
  } catch {
    return;
  }
}

async function leaveBeforeClosing(leavePage?: LeavePage): Promise<void> {
  try {
    await leavePage?.();
  } catch (error) {
    reportRejection('sign-out')(error);
  }
}

export function useLogout(endSession: () => void) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isLoggingOutRef = useRef(false);

  const logout = useCallback(
    async (leavePage?: LeavePage): Promise<void> => {
      if (isLoggingOutRef.current) return;
      isLoggingOutRef.current = true;
      setIsLoggingOut(true);
      const closingToken = getStoredToken();
      const isStillClosing = () =>
        isLoggingOutRef.current && !isOtherSessionStored(closingToken);
      const finish = () => {
        if (isStillClosing()) endSession();
        isLoggingOutRef.current = false;
      };

      window.addEventListener('pagehide', finish);
      await requestLogout(closingToken);
      if (isStillClosing()) await leaveBeforeClosing(leavePage);
      window.removeEventListener('pagehide', finish);
      finish();
      setIsLoggingOut(false);
    },
    [endSession]
  );

  return { logout, isLoggingOut, isLoggingOutRef };
}
