import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as authServiceModule from '../../../src/services/auth.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  AUTH_TOKEN_STORAGE_KEY,
  getStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { SESSION_SYNC_MESSAGES } from '../../../src/shared/auth/sessionSync';
import { useAuth } from '../../../src/shared/auth/useAuth';
import {
  EXPIRED_TEST_TOKEN,
  OTHER_SESSION_TEST_TOKEN,
  SESSION_TEST_TOKEN
} from '../../fixtures/auth/authFixtures';
import { createDeferred } from '../../test-utils/createDeferred';
import {
  stubFetchPendingUntilAbort,
  stubTimeoutSignalWithFakeTimers
} from '../../test-utils/fakeTimeoutSignal';
import { recordMessagesToOtherTabs } from '../../test-utils/otherTab';
import {
  getUnexpectedErrorReports,
  silenceConsoleError
} from '../../test-utils/unexpectedErrorReports';

const CREDENTIALS = { email: 'hortelano@example.com', password: 'Password1!' };

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

function holdLogout() {
  const answer = createDeferred<void>();
  const request = vi
    .spyOn(authServiceModule, 'logout')
    .mockReturnValue(answer.promise);
  return { request, confirm: () => act(async () => answer.resolve()) };
}

describe('useLogout', () => {
  beforeEach(() => {
    setStoredToken(SESSION_TEST_TOKEN);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('request', () => {
    it('ends the session when the server confirms it', async () => {
      const request = vi.spyOn(authServiceModule, 'logout').mockResolvedValue();
      const { result } = renderAuth();

      await act(() => result.current.logout());

      expect(request).toHaveBeenCalledOnce();
      expect(result.current.isAuthenticated).toBe(false);
      expect(getStoredToken()).toBeNull();
    });

    it('ends the session after 4800 ms without an answer', async () => {
      vi.useFakeTimers();
      stubTimeoutSignalWithFakeTimers();
      stubFetchPendingUntilAbort();
      const { result } = renderAuth();
      act(() => void result.current.logout());

      await act(() => vi.advanceTimersByTimeAsync(4_799));
      expect(result.current.isAuthenticated).toBe(true);
      await act(() => vi.advanceTimersByTimeAsync(1));

      expect(result.current.isAuthenticated).toBe(false);
      expect(getStoredToken()).toBeNull();
    });

    it('sends nothing when the stored token has expired', async () => {
      const request = vi.spyOn(authServiceModule, 'logout');
      const { result } = renderAuth();
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, EXPIRED_TEST_TOKEN);

      await act(() => result.current.logout());

      expect(request).not.toHaveBeenCalled();
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('sends one request when asked twice', async () => {
      const { request, confirm } = holdLogout();
      const { result } = renderAuth();

      act(() => {
        void result.current.logout();
        void result.current.logout();
      });
      await confirm();

      expect(request).toHaveBeenCalledOnce();
    });
  });

  describe('exit', () => {
    it('leaves the page while the session is still open', async () => {
      vi.spyOn(authServiceModule, 'logout').mockResolvedValue();
      const { result } = renderAuth();
      const wasOpen: boolean[] = [];
      const leavePage = vi.fn(async () => {
        wasOpen.push(getStoredToken() !== null);
      });

      await act(() => result.current.logout(leavePage));

      expect(wasOpen).toEqual([true]);
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('ends the session even if leaving the page fails', async () => {
      const consoleError = silenceConsoleError();
      vi.spyOn(authServiceModule, 'logout').mockResolvedValue();
      const { result } = renderAuth();

      await act(() =>
        result.current.logout(() => Promise.reject(new Error('No route')))
      );

      expect(result.current.isAuthenticated).toBe(false);
      expect(getUnexpectedErrorReports(consoleError)).toHaveLength(1);
    });

    it('forgets the token once when the tab closes during the wait', async () => {
      const messages = recordMessagesToOtherTabs();
      const { confirm } = holdLogout();
      const { result } = renderAuth();
      const leavePage = vi.fn(() => Promise.resolve());
      act(() => void result.current.logout(leavePage));

      act(() => {
        window.dispatchEvent(new Event('pagehide'));
      });

      expect(getStoredToken()).toBeNull();
      await confirm();
      expect(messages.map(({ type }) => type)).toEqual([
        SESSION_SYNC_MESSAGES.logout
      ]);
      expect(leavePage).not.toHaveBeenCalled();
    });

    it('forgets the token of a later session that closes the same way', async () => {
      vi.spyOn(authServiceModule, 'logout').mockResolvedValueOnce();
      vi.spyOn(authServiceModule, 'login').mockResolvedValue({
        token: OTHER_SESSION_TEST_TOKEN
      });
      const { result } = renderAuth();
      await act(() => result.current.logout());
      await act(() => result.current.login(CREDENTIALS));
      const { confirm } = holdLogout();
      act(() => void result.current.logout());

      act(() => {
        window.dispatchEvent(new Event('pagehide'));
      });

      expect(getStoredToken()).toBeNull();
      await confirm();
    });
  });

  it('leaves another session alone when it is stored by then', async () => {
    const messages = recordMessagesToOtherTabs();
    const { confirm } = holdLogout();
    const { result } = renderAuth();
    const leavePage = vi.fn(() => Promise.resolve());
    act(() => void result.current.logout(leavePage));
    setStoredToken(OTHER_SESSION_TEST_TOKEN);

    await confirm();

    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
    expect(leavePage).not.toHaveBeenCalled();
    expect(messages).toEqual([]);
    expect(result.current.isLoggingOut).toBe(false);
  });
});
