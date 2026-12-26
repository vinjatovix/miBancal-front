import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as authServiceModule from '../../../src/services/auth.service';
import {
  buildSessionFromToken,
  clearStoredToken,
  getStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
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
    succeed: () =>
      act(async () => answer.resolve({ token: SESSION_TEST_TOKEN })),
    reject: () =>
      act(async () => answer.reject(new ApiError('Unauthorized', 401)))
  };
}

async function renderHeldRenewal() {
  const token = createTokenAboutToRenew();
  setStoredToken(token);
  const session = buildSessionFromToken(token);
  const renewal = holdRenewal();
  const onRenewed = vi.fn();
  const onRejected = vi.fn();
  renderHook(() => useSessionRenewal(session, onRenewed, onRejected));
  await act(async () => vi.advanceTimersByTime(SECONDS_TO_RENEWAL * 1000));
  expect(authServiceModule.refreshToken).toHaveBeenCalledOnce();
  return { renewal, onRenewed, onRejected };
}

describe('useSessionRenewal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('stores the answer of the session that is still open', async () => {
    const { renewal, onRenewed } = await renderHeldRenewal();

    await renewal.succeed();

    expect(getStoredToken()).toBe(SESSION_TEST_TOKEN);
    expect(onRenewed).toHaveBeenCalledExactlyOnceWith(
      buildSessionFromToken(SESSION_TEST_TOKEN)
    );
  });

  it('discards the answer when the session was closed meanwhile', async () => {
    const { renewal, onRenewed } = await renderHeldRenewal();
    clearStoredToken();

    await renewal.succeed();

    expect(getStoredToken()).toBeNull();
    expect(onRenewed).not.toHaveBeenCalled();
  });

  it('discards the answer when another session is stored', async () => {
    const { renewal, onRenewed } = await renderHeldRenewal();
    setStoredToken(OTHER_SESSION_TEST_TOKEN);

    await renewal.succeed();

    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
    expect(onRenewed).not.toHaveBeenCalled();
  });

  it('closes the stored session on a 401', async () => {
    const { renewal, onRejected } = await renderHeldRenewal();

    await renewal.reject();

    expect(onRejected).toHaveBeenCalledOnce();
  });

  it('ignores a 401 when another session is stored', async () => {
    const { renewal, onRejected } = await renderHeldRenewal();
    setStoredToken(OTHER_SESSION_TEST_TOKEN);

    await renewal.reject();

    expect(onRejected).not.toHaveBeenCalled();
  });
});
