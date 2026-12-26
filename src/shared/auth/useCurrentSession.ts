import { useCallback, useRef, useState } from 'react';

import type { AuthSession } from '../../types/auth';
import {
  getInitialSession,
  isSameSession,
  notifySessionEnded,
  SESSION_ENDINGS,
  type SessionEnding
} from './session';

export function useCurrentSession() {
  const [session, setSession] = useState<AuthSession | null>(getInitialSession);
  const sessionRef = useRef(session);

  const replaceSession = useCallback(
    (nextSession: AuthSession | null, ending: SessionEnding) => {
      const previousToken = sessionRef.current?.token;
      sessionRef.current = nextSession;
      setSession(nextSession);
      const continues =
        !previousToken ||
        (nextSession !== null &&
          isSameSession(previousToken, nextSession.token));
      if (!continues) notifySessionEnded(ending);
    },
    []
  );

  const openSession = useCallback(
    (nextSession: AuthSession) =>
      replaceSession(nextSession, SESSION_ENDINGS.closed),
    [replaceSession]
  );

  const closeSession = useCallback(
    (ending: SessionEnding) => replaceSession(null, ending),
    [replaceSession]
  );

  return { session, sessionRef, openSession, closeSession };
}
