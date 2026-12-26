import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as authServiceModule from '../../../src/services/auth.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  getStoredToken,
  notifySessionPurged,
  setStoredToken
} from '../../../src/shared/auth/session';
import { SESSION_SYNC_MESSAGES } from '../../../src/shared/auth/sessionSync';
import { useAuth } from '../../../src/shared/auth/useAuth';
import { toastStore } from '../../../src/shared/toast/toastStore';
import {
  OTHER_SESSION_TEST_TOKEN,
  SESSION_TEST_TOKEN
} from '../../fixtures/auth/authFixtures';
import { createDeferred } from '../../test-utils/createDeferred';
import {
  receiveFromOtherTab,
  recordMessagesToOtherTabs
} from '../../test-utils/otherTab';

function renderAuth() {
  const loadingStates: boolean[] = [];
  const rendered = renderHook(
    () => {
      const auth = useAuth();
      loadingStates.push(auth.isLoading);
      return auth;
    },
    { wrapper: AuthProvider }
  );
  return { ...rendered, loadingStates };
}

function startLogout() {
  const answer = createDeferred<void>();
  vi.spyOn(authServiceModule, 'logout').mockReturnValue(answer.promise);
  const rendered = renderAuth();
  act(() => void rendered.result.current.logout());
  return { ...rendered, confirm: () => act(async () => answer.resolve()) };
}

describe('AuthProvider: signing out', () => {
  beforeEach(() => {
    toastStore.clearToasts();
    setStoredToken(SESSION_TEST_TOKEN);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['a 401 of another request', () => notifySessionPurged()],
    [
      'a sign-out in another tab',
      () => receiveFromOtherTab({ type: SESSION_SYNC_MESSAGES.logout })
    ],
    ['a request to clear the session', undefined]
  ])('stays in progress after %s', async (_case, interrupt) => {
    const { result, confirm } = startLogout();

    await act(async () => (interrupt ?? result.current.clearSession)());

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isLoggingOut).toBe(true);
    await confirm();
    expect(result.current.isAuthenticated).toBe(false);
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('keeps the session that another tab opens meanwhile', async () => {
    const { result, confirm } = startLogout();
    act(() => {
      setStoredToken(OTHER_SESSION_TEST_TOKEN);
      receiveFromOtherTab({
        type: SESSION_SYNC_MESSAGES.login,
        token: OTHER_SESSION_TEST_TOKEN
      });
    });

    await confirm();

    expect(result.current.session?.token).toBe(OTHER_SESSION_TEST_TOKEN);
    expect(result.current.isLoggingOut).toBe(false);
    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
  });

  it('does not mark the app as loading', async () => {
    const { loadingStates, confirm } = startLogout();

    await confirm();

    expect(loadingStates).not.toContain(true);
  });

  it('clears the session without asking the server', async () => {
    const request = vi.spyOn(authServiceModule, 'logout');
    const messages = recordMessagesToOtherTabs();
    const { result } = renderAuth();

    await act(() => result.current.clearSession());

    expect(result.current.isAuthenticated).toBe(false);
    expect(getStoredToken()).toBeNull();
    expect(messages.map(({ type }) => type)).toEqual([
      SESSION_SYNC_MESSAGES.logout
    ]);
    expect(request).not.toHaveBeenCalled();
  });
});
