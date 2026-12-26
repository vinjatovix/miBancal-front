import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiFetch } from '../../src/services/api';
import {
  getStoredToken,
  clearStoredToken,
  setStoredToken,
  subscribeToSessionPurge
} from '../../src/shared/auth/session';
import {
  OTHER_SESSION_TEST_TOKEN,
  RENEWED_SESSION_TEST_TOKEN,
  SESSION_TEST_TOKEN
} from '../fixtures/auth/authFixtures';
import {
  errorResponse,
  okResponse,
  stubFetchByRequest,
  stubFetchHeld
} from '../test-utils/stubFetch';

const PROTECTED_PATH = '/api/v1/locations';
const PUBLIC_PATH = '/api/v1/plants';

function rejectWithUnauthorized() {
  return errorResponse(401, { message: 'Unauthorized' });
}

function storeSession(token: string | null) {
  if (token === null) clearStoredToken();
  else setStoredToken(token);
}

describe('apiFetch with a late 401', () => {
  const onPurge = vi.fn();
  let unsubscribe: () => void;

  beforeEach(() => {
    onPurge.mockClear();
    unsubscribe = subscribeToSessionPurge(onPurge);
  });

  afterEach(() => {
    unsubscribe();
    vi.unstubAllGlobals();
  });

  it.each([
    ['another session', SESSION_TEST_TOKEN, OTHER_SESSION_TEST_TOKEN],
    ['a session opened after an anonymous request', null, SESSION_TEST_TOKEN]
  ])('keeps %s that is stored by then', async (_case, sent, stored) => {
    const { releaseAll } = stubFetchHeld(rejectWithUnauthorized);
    storeSession(sent);
    const request = apiFetch(PROTECTED_PATH);
    setStoredToken(stored);

    releaseAll();

    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(getStoredToken()).toBe(stored);
    expect(onPurge).not.toHaveBeenCalled();
  });

  it('closes the same session after it was renewed', async () => {
    const { releaseAll } = stubFetchHeld(rejectWithUnauthorized);
    setStoredToken(SESSION_TEST_TOKEN);
    const request = apiFetch(PROTECTED_PATH);
    setStoredToken(RENEWED_SESSION_TEST_TOKEN);

    releaseAll();

    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(getStoredToken()).toBeNull();
    expect(onPurge).toHaveBeenCalledOnce();
  });

  it('notifies the purge when no session is stored', async () => {
    stubFetchByRequest(rejectWithUnauthorized);

    await expect(apiFetch(PROTECTED_PATH)).rejects.toMatchObject({
      status: 401
    });

    expect(onPurge).toHaveBeenCalledOnce();
  });

  it.each([
    ['the same session is stored', SESSION_TEST_TOKEN],
    ['another session is stored', OTHER_SESSION_TEST_TOKEN],
    ['the session was closed meanwhile', null]
  ])('repeats a public GET without token when %s', async (_case, stored) => {
    const { fetchMock, releaseAll } = stubFetchHeld((_url, init) =>
      new Headers(init?.headers).has('Authorization')
        ? rejectWithUnauthorized()
        : okResponse({ data: [] })
    );
    setStoredToken(SESSION_TEST_TOKEN);
    const request = apiFetch(PUBLIC_PATH);
    storeSession(stored);

    releaseAll();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    releaseAll();

    await expect(request).resolves.toEqual({ data: [] });
  });
});
