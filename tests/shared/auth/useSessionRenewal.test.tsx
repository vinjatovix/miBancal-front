import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as authServiceModule from '../../../src/services/auth.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  buildSessionFromToken,
  clearStoredToken,
  getStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { SESSION_SYNC_MESSAGES } from '../../../src/shared/auth/sessionSync';
import { useAuth } from '../../../src/shared/auth/useAuth';
import { useSessionRenewal } from '../../../src/shared/auth/useSessionRenewal';
import { ApiError } from '../../../src/shared/errors/ApiError';
import type { AuthTokenResponse } from '../../../src/types/auth';
import {
  createTestJwt,
  OTHER_SESSION_TEST_TOKEN,
  SESSION_ID,
  SESSION_TEST_TOKEN
} from '../../fixtures/auth/authFixtures';
import { createDeferred } from '../../test-utils/createDeferred';
import { recordMessagesToOtherTabs } from '../../test-utils/otherTab';

const SECONDS_TO_RENEWAL = 100;
const RENEWAL_MARGIN_SECONDS = 300;

function createTokenAboutToRenew() {
  return createTestJwt({
    sid: SESSION_ID,
    exp:
      Math.floor(Date.now() / 1000) +
      RENEWAL_MARGIN_SECONDS +
      SECONDS_TO_RENEWAL
  });
}

function holdRenewal() {
  const answer = createDeferred<AuthTokenResponse>();
  vi.spyOn(authServiceModule, 'refreshToken').mockReturnValueOnce(
    answer.promise
  );
  return {
    succeed: (token = SESSION_TEST_TOKEN) =>
      act(async () => answer.resolve({ token })),
    reject: () =>
      act(async () => answer.reject(new ApiError('Unauthorized', 401)))
  };
}

async function renderHeldRenewal() {
  const token = createTokenAboutToRenew();
  setStoredToken(token);
  const session = buildSessionFromToken(token);
  const renewal = holdRenewal();
  const messages = recordMessagesToOtherTabs();
  const onRenewed = vi.fn();
  const onRejected = vi.fn();
  renderHook(() => useSessionRenewal(session, onRenewed, onRejected));
  await act(async () => vi.advanceTimersByTime(SECONDS_TO_RENEWAL * 1000));
  expect(authServiceModule.refreshToken).toHaveBeenCalledOnce();
  return { renewal, messages, onRenewed, onRejected };
}

describe('useSessionRenewal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shares the answer of the session that is still open', async () => {
    const { renewal, messages, onRenewed } = await renderHeldRenewal();

    await renewal.succeed();

    expect(getStoredToken()).toBe(SESSION_TEST_TOKEN);
    expect(onRenewed).toHaveBeenCalledExactlyOnceWith(
      buildSessionFromToken(SESSION_TEST_TOKEN)
    );
    expect(messages).toEqual([
      expect.objectContaining({
        type: SESSION_SYNC_MESSAGES.refresh,
        token: SESSION_TEST_TOKEN
      })
    ]);
  });

  it('closes the session when the answer is unreadable', async () => {
    const { renewal, messages, onRenewed, onRejected } =
      await renderHeldRenewal();

    await renewal.succeed('unreadable');

    expect(onRejected).toHaveBeenCalledOnce();
    expect(onRenewed).not.toHaveBeenCalled();
    expect(messages).toEqual([]);
  });

  it('discards the answer when the session was closed meanwhile', async () => {
    const { renewal, messages, onRenewed } = await renderHeldRenewal();
    clearStoredToken();

    await renewal.succeed();

    expect(getStoredToken()).toBeNull();
    expect(onRenewed).not.toHaveBeenCalled();
    expect(messages).toEqual([]);
  });

  it('discards the answer when another session is stored', async () => {
    const { renewal, onRenewed } = await renderHeldRenewal();
    setStoredToken(OTHER_SESSION_TEST_TOKEN);

    await renewal.succeed();

    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
    expect(onRenewed).not.toHaveBeenCalled();
  });

  it('ends the session on a 401 without asking the server', async () => {
    setStoredToken(createTokenAboutToRenew());
    const logout = vi.spyOn(authServiceModule, 'logout');
    const renewal = holdRenewal();
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await act(async () => vi.advanceTimersByTime(SECONDS_TO_RENEWAL * 1000));

    await renewal.reject();

    expect(result.current.isAuthenticated).toBe(false);
    expect(logout).not.toHaveBeenCalled();
  });

  it('ignores a 401 when another session is stored', async () => {
    const { renewal, onRejected } = await renderHeldRenewal();
    setStoredToken(OTHER_SESSION_TEST_TOKEN);

    await renewal.reject();

    expect(onRejected).not.toHaveBeenCalled();
  });
});
