import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as authServiceModule from '../../../src/services/auth.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  getStoredToken,
  notifySessionPurged,
  SESSION_ENDINGS,
  setStoredToken,
  subscribeToSessionEnd
} from '../../../src/shared/auth/session';
import { SESSION_SYNC_MESSAGES } from '../../../src/shared/auth/sessionSync';
import { useAuth } from '../../../src/shared/auth/useAuth';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../src/shared/errors/NetworkError';
import { toastStore } from '../../../src/shared/toast/toastStore';
import {
  OTHER_SESSION_TEST_TOKEN,
  RENEWED_SESSION_TEST_TOKEN,
  SESSION_TEST_TOKEN
} from '../../fixtures/auth/authFixtures';
import {
  receiveFromOtherTab,
  recordMessagesToOtherTabs
} from '../../test-utils/otherTab';

const onSessionEnd = vi.fn();
const CREDENTIALS = { email: 'hortelano@example.com', password: 'Password1!' };

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider }).result;
}

describe('AuthProvider: end of the session', () => {
  let unsubscribe: () => void;

  beforeEach(() => {
    toastStore.clearToasts();
    onSessionEnd.mockClear();
    unsubscribe = subscribeToSessionEnd(onSessionEnd);
    setStoredToken(SESSION_TEST_TOKEN);
  });

  afterEach(() => {
    unsubscribe();
    vi.restoreAllMocks();
  });

  it('is rejected once after a 401 of any request', async () => {
    const result = renderAuth();

    await act(async () => {
      notifySessionPurged();
      await result.current.clearSession();
    });

    expect(onSessionEnd).toHaveBeenCalledExactlyOnceWith(
      SESSION_ENDINGS.rejected
    );
  });

  it.each([
    [SESSION_ENDINGS.rejected, 'a 401', new ApiError('Unauthorized', 401)],
    [
      SESSION_ENDINGS.closed,
      'a server error',
      new ApiError('Internal Server Error', 500)
    ],
    [
      SESSION_ENDINGS.closed,
      'a network failure',
      new NetworkError(new TypeError('offline'))
    ]
  ])('is %s when signing out receives %s', async (ending, _case, error) => {
    vi.spyOn(authServiceModule, 'logout').mockRejectedValue(error);
    const result = renderAuth();

    await act(() => result.current.logout());

    expect(onSessionEnd).toHaveBeenCalledExactlyOnceWith(ending);
  });

  it('is closed when the server confirms the sign-out', async () => {
    vi.spyOn(authServiceModule, 'logout').mockResolvedValue();
    const result = renderAuth();

    await act(() => result.current.logout());

    expect(onSessionEnd).toHaveBeenCalledExactlyOnceWith(
      SESSION_ENDINGS.closed
    );
  });

  it('is closed when the app clears it', async () => {
    const result = renderAuth();

    await act(() => result.current.clearSession());

    expect(onSessionEnd).toHaveBeenCalledExactlyOnceWith(
      SESSION_ENDINGS.closed
    );
  });

  it('is closed when the person signs in with another account', async () => {
    vi.spyOn(authServiceModule, 'login').mockResolvedValue({
      token: OTHER_SESSION_TEST_TOKEN
    });
    const result = renderAuth();

    await act(() => result.current.login(CREDENTIALS));

    expect(onSessionEnd).toHaveBeenCalledExactlyOnceWith(
      SESSION_ENDINGS.closed
    );
  });

  it('is closed when another tab opens a different session', () => {
    renderAuth();

    act(() =>
      receiveFromOtherTab({
        type: SESSION_SYNC_MESSAGES.login,
        token: OTHER_SESSION_TEST_TOKEN
      })
    );

    expect(onSessionEnd).toHaveBeenCalledExactlyOnceWith(
      SESSION_ENDINGS.closed
    );
  });

  it('is closed in another tab once, with the usual warning', () => {
    renderAuth();

    act(() => {
      receiveFromOtherTab({ type: SESSION_SYNC_MESSAGES.logout });
      receiveFromOtherTab({ type: SESSION_SYNC_MESSAGES.logout });
    });

    expect(onSessionEnd).toHaveBeenCalledExactlyOnceWith(
      SESSION_ENDINGS.closedInOtherTab
    );
    expect(toastStore.getSnapshot().map(({ message }) => message)).toEqual([
      'La sesión se ha cerrado en otra pestaña'
    ]);
    expect(getStoredToken()).toBeNull();
  });

  it('keeps the token of another session when a late sign-out arrives', () => {
    const result = renderAuth();
    setStoredToken(OTHER_SESSION_TEST_TOKEN);

    act(() => receiveFromOtherTab({ type: SESSION_SYNC_MESSAGES.logout }));

    expect(result.current.isAuthenticated).toBe(false);
    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
  });

  it('tells the other tabs only once when more 401 arrive', () => {
    const messages = recordMessagesToOtherTabs();
    renderAuth();

    act(() => {
      notifySessionPurged();
      notifySessionPurged();
    });

    expect(messages.map(({ type }) => type)).toEqual([
      SESSION_SYNC_MESSAGES.logout
    ]);
  });

  it('does not end when it is renewed or when it never started', () => {
    renderAuth();
    act(() =>
      receiveFromOtherTab({
        type: SESSION_SYNC_MESSAGES.refresh,
        token: RENEWED_SESSION_TEST_TOKEN
      })
    );
    expect(onSessionEnd).not.toHaveBeenCalled();
    act(() => notifySessionPurged());
    onSessionEnd.mockClear();

    act(() => notifySessionPurged());

    expect(onSessionEnd).not.toHaveBeenCalled();
  });
});
