import { useEffect } from 'react';

import * as authService from '../../services/auth.service';
import type { AuthSession } from '../../types/auth';
import { ApiError } from '../errors/ApiError';
import {
  buildSessionFromToken,
  setStoredToken,
  TOKEN_REFRESH_MARGIN_MS
} from './session';
import { broadcastSessionRefresh } from './sessionSync';

const MAX_TIMEOUT_DELAY_MS = 2_147_483_647;
const UNAUTHORIZED_STATUS = 401;

interface SessionRenewalOutcomes {
  readonly onRenewed: (session: AuthSession) => void;
  readonly onRejected: () => void;
}

function renewalDelay(expiresAt: number): number {
  const refreshTimestamp = expiresAt * 1000 - TOKEN_REFRESH_MARGIN_MS;
  const rawDelay = refreshTimestamp - Date.now();
  return Math.min(Math.max(0, rawDelay), MAX_TIMEOUT_DELAY_MS);
}

async function renewSession({
  onRenewed,
  onRejected
}: SessionRenewalOutcomes): Promise<void> {
  try {
    const { token } = await authService.refreshToken();
    const nextSession = buildSessionFromToken(token);
    if (!nextSession) {
      onRejected();
      return;
    }
    setStoredToken(token);
    broadcastSessionRefresh(token);
    onRenewed(nextSession);
  } catch (error) {
    if (error instanceof ApiError && error.status === UNAUTHORIZED_STATUS) {
      onRejected();
    }
  }
}

export function useSessionRenewal(
  session: AuthSession | null,
  onRenewed: SessionRenewalOutcomes['onRenewed'],
  onRejected: SessionRenewalOutcomes['onRejected']
): void {
  useEffect(() => {
    if (!session) return;

    const timer = setTimeout(() => {
      void renewSession({ onRenewed, onRejected });
    }, renewalDelay(session.expiresAt));

    return () => {
      clearTimeout(timer);
    };
  }, [session, onRenewed, onRejected]);
}
