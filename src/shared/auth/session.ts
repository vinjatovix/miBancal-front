import type { AuthSession } from '../../types/auth';
import { isTokenExpired, parseJwtPayload } from './jwt';
import { purgeLegacySessionTransferEntries } from './sessionTransfer';

export const AUTH_TOKEN_STORAGE_KEY = 'auth_token';
export const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000;

type PurgeListener = () => void;
const purgeListeners = new Set<PurgeListener>();

export const SESSION_ENDINGS = {
  closed: 'closed',
  closedInOtherTab: 'closedInOtherTab',
  rejected: 'rejected'
} as const;

export type SessionEnding =
  (typeof SESSION_ENDINGS)[keyof typeof SESSION_ENDINGS];

type SessionEndListener = (ending: SessionEnding) => void;
const sessionEndListeners = new Set<SessionEndListener>();

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return;
  }
}

export function getStoredToken(): string | null {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (!token) {
      return null;
    }

    const payload = parseJwtPayload(token);
    if (!payload || isTokenExpired(payload.exp)) {
      clearStoredToken();
      return null;
    }

    return token;
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    return;
  }
}

export function isSameSession(token: string, otherToken: string): boolean {
  if (token === otherToken) return true;
  const payload = parseJwtPayload(token);
  const otherPayload = parseJwtPayload(otherToken);
  if (!payload || !otherPayload) return false;
  return payload.id === otherPayload.id && payload.sid === otherPayload.sid;
}

export function isSessionStored(token: string): boolean {
  const storedToken = getStoredToken();
  return storedToken !== null && isSameSession(token, storedToken);
}

export function isOtherSessionStored(token: string | null): boolean {
  const storedToken = getStoredToken();
  if (storedToken === null) return false;
  return token === null || !isSameSession(token, storedToken);
}

export function buildSessionFromToken(token: string): AuthSession | null {
  const payload = parseJwtPayload(token);
  if (!payload || isTokenExpired(payload.exp)) {
    return null;
  }

  return {
    token,
    user: {
      id: payload.id,
      email: payload.email,
      username: payload.username,
      roles: payload.roles
    },
    expiresAt: payload.exp
  };
}

export function getInitialSession(): AuthSession | null {
  purgeLegacySessionTransferEntries();
  const storedToken = getStoredToken();
  return storedToken ? buildSessionFromToken(storedToken) : null;
}

export function subscribeToSessionEnd(
  listener: SessionEndListener
): () => void {
  sessionEndListeners.add(listener);
  return () => {
    sessionEndListeners.delete(listener);
  };
}

export function notifySessionEnded(ending: SessionEnding): void {
  for (const listener of sessionEndListeners) {
    listener(ending);
  }
}

export function subscribeToSessionPurge(listener: PurgeListener): () => void {
  purgeListeners.add(listener);
  return () => {
    purgeListeners.delete(listener);
  };
}

export function notifySessionPurged(): void {
  for (const listener of purgeListeners) {
    listener();
  }
}
