import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authService } from '../../src/services/auth.service';
import { setStoredToken } from '../../src/shared/auth/session';
import { NetworkError } from '../../src/shared/errors/NetworkError';
import { SESSION_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import {
  API_URL,
  errorResponse,
  JSON_HEADERS,
  lastRequest,
  okResponse,
  stubFetchByRequest
} from '../test-utils/stubFetch';

const TIME_LIMIT_MS = 45_000;

describe('authService.logoutAll', () => {
  beforeEach(() => {
    setStoredToken(SESSION_TEST_TOKEN);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('asks the server to close every session of the account', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const fetchMock = stubFetchByRequest(() => ({
      ...okResponse(undefined),
      status: 204
    }));

    await expect(authService.logoutAll()).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(timeout).toHaveBeenCalledExactlyOnceWith(TIME_LIMIT_MS);
    expect(lastRequest(fetchMock)).toEqual({
      url: `${API_URL}/api/v1/auth/logout/all`,
      init: {
        method: 'POST',
        headers: {
          ...JSON_HEADERS,
          Authorization: `Bearer ${SESSION_TEST_TOKEN}`
        }
      }
    });
  });

  it.each([401, 409])('rejects with the status of a %i', async (status) => {
    stubFetchByRequest(() => errorResponse(status, { message: 'Failed' }));

    await expect(authService.logoutAll()).rejects.toMatchObject({ status });
  });

  it('rejects when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

    await expect(authService.logoutAll()).rejects.toBeInstanceOf(NetworkError);
  });
});
