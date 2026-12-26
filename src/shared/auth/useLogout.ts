import { useCallback, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import * as authService from '../../services/auth.service';
import { reportRejection } from '../observability/reportRejection';
import { isUnauthorizedError } from '../errors/isUnauthorizedError';
import {
  getStoredToken,
  isOtherSessionStored,
  SESSION_ENDINGS,
  type SessionEnding
} from './session';

type LeavePage = () => Promise<void>;

async function requestLogout(): Promise<SessionEnding> {
  if (getStoredToken() === null) return SESSION_ENDINGS.closed;
  try {
    await authService.logout();
    return SESSION_ENDINGS.closed;
  } catch (error) {
    return isUnauthorizedError(error)
      ? SESSION_ENDINGS.rejected
      : SESSION_ENDINGS.closed;
  }
}

async function leaveBeforeClosing(leavePage?: LeavePage): Promise<void> {
  try {
    await leavePage?.();
  } catch (error) {
    reportRejection('sign-out')(error);
  }
}

export function useLogout(endSession: (ending: SessionEnding) => void) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isLoggingOutRef = useRef(false);

  const closeCurrentSession = useCallback(
    async (
      askServer: () => Promise<SessionEnding>,
      leavePage?: LeavePage
    ): Promise<void> => {
      if (isLoggingOutRef.current) return;
      isLoggingOutRef.current = true;
      flushSync(() => setIsLoggingOut(true));
      const closingToken = getStoredToken();
      const isStillClosing = () =>
        isLoggingOutRef.current && !isOtherSessionStored(closingToken);
      const finish = (ending: SessionEnding) => {
        if (isStillClosing()) endSession(ending);
        isLoggingOutRef.current = false;
      };

      const finishOnExit = () => finish(SESSION_ENDINGS.closed);

      window.addEventListener('pagehide', finishOnExit);
      const ending = await askServer();
      if (isStillClosing()) await leaveBeforeClosing(leavePage);
      window.removeEventListener('pagehide', finishOnExit);
      finish(ending);
      setIsLoggingOut(false);
    },
    [endSession]
  );

  const logout = useCallback(
    (leavePage?: LeavePage) => closeCurrentSession(requestLogout, leavePage),
    [closeCurrentSession]
  );

  const clearSession = useCallback(
    (leavePage?: LeavePage) =>
      closeCurrentSession(async () => SESSION_ENDINGS.closed, leavePage),
    [closeCurrentSession]
  );

  return { logout, clearSession, isLoggingOut, isLoggingOutRef };
}
