import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  apiFetch,
  apiFetchResponse,
  readResponseBlob
} from '../../src/services/api';
import {
  DEFAULT_TIMEOUT_MS,
  MUTATION_TIMEOUT_MS,
  defaultTimeoutFor
} from '../../src/services/requestSignal';
import {
  AUTH_TOKEN_STORAGE_KEY,
  clearStoredToken,
  setStoredToken,
  subscribeToSessionPurge
} from '../../src/shared/auth/session';
import { ApiError } from '../../src/shared/errors/ApiError';
import { NetworkError } from '../../src/shared/errors/NetworkError';
import {
  EXPIRED_TEST_TOKEN,
  VALID_TEST_TOKEN
} from '../fixtures/auth/authFixtures';
import {
  stubFetchPendingUntilAbort,
  stubTimeoutSignalWithFakeTimers
} from '../test-utils/fakeTimeoutSignal';
import { API_URL } from '../test-utils/stubFetch';

type MockFetchResponse = {
  ok: boolean;
  status: number;
  statusText: string;
  contentType: string | null;
  json: () => Promise<unknown>;
};

function createFetchMock(response: Partial<MockFetchResponse>) {
  const contentType =
    response.contentType === undefined
      ? 'application/json; charset=utf-8'
      : response.contentType;
  return vi.fn<(...args: [string, RequestInit?]) => Promise<Response>>(() =>
    Promise.resolve({
      ok: response.ok ?? true,
      status: response.status ?? 200,
      statusText: response.statusText ?? '',
      headers: new Headers(
        contentType === null ? {} : { 'content-type': contentType }
      ),
      json: response.json ?? (() => Promise.resolve({}))
    } as Response)
  );
}

function getCapturedInit(
  mock: ReturnType<typeof createFetchMock>
): RequestInit | undefined {
  return mock.mock.calls[0]?.[1];
}

function stubFetchRejection(reason: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(reason))
  );
}

async function captureError(promise: Promise<unknown>) {
  return promise.catch((caughtError: unknown) => caughtError);
}

describe('apiFetch', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it.each([
    [
      'returns data on 200 success',
      { ok: true, json: () => Promise.resolve({ ok: true }) },
      { ok: true }
    ],
    [
      'returns undefined for 204 No Content',
      { ok: true, status: 204, contentType: null },
      undefined
    ],
    [
      'returns data for 201 with json body',
      { ok: true, status: 201, json: () => Promise.resolve({ id: '123' }) },
      { id: '123' }
    ],
    [
      'returns undefined for 201 with empty or non-json body',
      { ok: true, status: 201, contentType: null },
      undefined
    ],
    [
      'returns data for 202 with json body',
      { ok: true, status: 202, json: () => Promise.resolve({ id: '123' }) },
      { id: '123' }
    ],
    [
      'returns undefined for 202 without body',
      { ok: true, status: 202, contentType: null },
      undefined
    ]
  ])('%s', async (_, mockConfig, expected) => {
    vi.stubGlobal('fetch', createFetchMock(mockConfig));
    const result = await apiFetch('/test');
    expect(result).toEqual(expected);
  });

  it('returns undefined when content-length header is 0', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          statusText: 'OK',
          headers: new Headers({
            'content-type': 'application/json',
            'content-length': '0'
          }),
          json: () => Promise.reject(new SyntaxError('Unexpected end of JSON'))
        } as unknown as Response)
      )
    );

    const result = await apiFetch('/test');

    expect(result).toBeUndefined();
  });

  it('throws when response declares application/json but body contains malformed json', async () => {
    vi.stubGlobal(
      'fetch',
      createFetchMock({
        ok: true,
        status: 200,
        contentType: 'application/json',
        json: () => Promise.reject(new SyntaxError('Unexpected token'))
      })
    );

    await expect(apiFetch('/test')).rejects.toThrow(SyntaxError);
  });

  it('merges custom headers with default Content-Type', async () => {
    const fetchMock = createFetchMock({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/test', {
      headers: {
        'If-Match': '"abc123etag"'
      }
    });

    const init = getCapturedInit(fetchMock);
    const headers = new Headers(init?.headers);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('If-Match')).toBe('"abc123etag"');
  });

  it('merges custom headers with default Content-Type (using Headers)', async () => {
    const fetchMock = createFetchMock({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/test', {
      headers: new Headers({
        'If-Match': '"abc123etag"'
      })
    });

    const init = getCapturedInit(fetchMock);
    const headers = new Headers(init?.headers);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('If-Match')).toBe('"abc123etag"');
  });

  it('merges custom headers with default Content-Type (using Array)', async () => {
    const fetchMock = createFetchMock({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/test', {
      headers: [['If-Match', '"abc123etag"']]
    });

    const init = getCapturedInit(fetchMock);
    const headers = new Headers(init?.headers);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('If-Match')).toBe('"abc123etag"');
  });

  it('injects Authorization Bearer header when token is stored', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    const fetchMock = createFetchMock({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/test');

    const init = getCapturedInit(fetchMock);
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBe(`Bearer ${VALID_TEST_TOKEN}`);
  });

  it('does not inject Authorization header when no token is stored', async () => {
    const fetchMock = createFetchMock({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/test');

    const init = getCapturedInit(fetchMock);
    const headers = new Headers(init?.headers);
    expect(headers.has('Authorization')).toBe(false);
  });

  it('clears expired token and does not inject Authorization header', async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, EXPIRED_TEST_TOKEN);
    const fetchMock = createFetchMock({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/test');

    const init = getCapturedInit(fetchMock);
    const headers = new Headers(init?.headers);
    expect(headers.has('Authorization')).toBe(false);
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('purges session on 401 response', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    vi.stubGlobal(
      'fetch',
      createFetchMock({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ message: 'Unauthorized' })
      })
    );

    await captureError(apiFetch('/admin'));

    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('transparently retries public GET endpoint on 401 without Authorization', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ message: 'Unauthorized' })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ data: ['plant-1'] })
      });
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiFetch('/api/v1/plants');

    expect(result).toEqual({ data: ['plant-1'] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const retryHeaders = new Headers(
      (fetchMock.mock.calls[1][1] as RequestInit).headers
    );
    expect(retryHeaders.has('Authorization')).toBe(false);
  });

  it.each(['/api/v1/anomalies', '/api/v1/anomalies/pulgon-verde'])(
    'transparently retries the public anomalies GET %s on 401 without Authorization',
    async (path) => {
      setStoredToken(VALID_TEST_TOKEN);
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          headers: new Headers({ 'content-type': 'application/json' }),
          json: () => Promise.resolve({ message: 'Unauthorized' })
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          statusText: 'OK',
          headers: new Headers({ 'content-type': 'application/json' }),
          json: () => Promise.resolve({ slug: 'pulgon-verde' })
        });
      vi.stubGlobal('fetch', fetchMock);

      const result = await apiFetch(path);

      expect(result).toEqual({ slug: 'pulgon-verde' });
      expect(fetchMock).toHaveBeenCalledTimes(2);
      const retryHeaders = new Headers(
        (fetchMock.mock.calls[1][1] as RequestInit).headers
      );
      expect(retryHeaders.has('Authorization')).toBe(false);
    }
  );

  it('strips any custom Authorization header on public endpoint retry', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ message: 'Unauthorized' })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ data: ['plant-1'] })
      });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/v1/plants', {
      headers: {
        Authorization: 'Bearer custom-token'
      }
    });

    const retryHeaders = new Headers(
      (fetchMock.mock.calls[1][1] as RequestInit).headers
    );
    expect(retryHeaders.has('Authorization')).toBe(false);
  });

  it('does not retry non-public endpoint on 401', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      headers: new Headers({ 'content-type': 'application/json' }),
      json: () => Promise.resolve({ message: 'Unauthorized' })
    });
    vi.stubGlobal('fetch', fetchMock);

    await captureError(apiFetch('/api/v1/user/profile'));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not retry non-GET request on 401 for public endpoint', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      headers: new Headers({ 'content-type': 'application/json' }),
      json: () => Promise.resolve({ message: 'Unauthorized' })
    });
    vi.stubGlobal('fetch', fetchMock);

    await captureError(
      apiFetch('/api/v1/plants', {
        method: 'POST',
        body: JSON.stringify({ name: 'tomato' })
      })
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws ApiError with json message and errors', async () => {
    vi.stubGlobal(
      'fetch',
      createFetchMock({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: () =>
          Promise.resolve({
            message: 'Invalid input',
            errors: { name: 'required' }
          })
      })
    );

    const error = await captureError(apiFetch('/test'));
    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(400);
    expect(apiError.message).toBe('Invalid input');
    expect(apiError.errors).toEqual({ name: 'required' });
  });

  it.each([
    [
      'handles a json error response whose body cannot be parsed',
      {
        ok: false,
        status: 500,
        statusText: 'Server Error',
        json: () => Promise.reject(new SyntaxError('fail'))
      },
      500,
      'API error: 500 Server Error'
    ],
    [
      'does not read an html error body and keeps the status',
      {
        ok: false,
        status: 502,
        contentType: 'text/html',
        json: () => Promise.resolve({ message: 'ignored' })
      },
      502,
      'API error: 502'
    ],
    [
      'keeps the status of an error response without body or content-type',
      { ok: false, status: 503, contentType: null },
      503,
      'API error: 503'
    ],
    [
      'throws ApiError with status 401',
      {
        ok: false,
        status: 401,
        json: () => Promise.resolve({ message: 'Unauthorized' })
      },
      401,
      'Unauthorized'
    ]
  ])('%s', async (_, mockConfig, expectedStatus, expectedMessage) => {
    vi.stubGlobal('fetch', createFetchMock(mockConfig));

    const error = await captureError(apiFetch('/test'));
    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(expectedStatus);
    if (expectedMessage) {
      expect(apiError.message).toBe(expectedMessage);
    }
  });

  it('rethrows the same AbortError when the request is cancelled', async () => {
    const abortError = new DOMException('x', 'AbortError');
    stubFetchRejection(abortError);

    const error = await captureError(apiFetch('/test'));
    expect(error).toBe(abortError);
  });

  it('throws a NetworkError keeping the original cause when fetch rejects', async () => {
    const cause = new TypeError('Failed to fetch');
    stubFetchRejection(cause);

    const error = await captureError(apiFetch('/test'));
    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).cause).toBe(cause);
  });

  it('throws NetworkError when request times out', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(
                new DOMException(
                  'The operation was aborted due to timeout',
                  'TimeoutError'
                )
              );
            });
          })
      )
    );

    const error = await captureError(apiFetch('/test', { timeout: 10 }));

    expect(error).toBeInstanceOf(NetworkError);
  });

  it('rethrows AbortError when cancelled by external signal', async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(
                new DOMException('This operation was aborted', 'AbortError')
              );
            });
          })
      )
    );

    const promise = apiFetch('/test', {
      signal: controller.signal,
      timeout: 5000
    });
    controller.abort();
    const error = await captureError(promise);

    expect(error).toBeInstanceOf(DOMException);
    expect((error as DOMException).name).toBe('AbortError');
  });

  it('rethrows AbortError when passed an already-aborted signal', async () => {
    const controller = new AbortController();
    controller.abort();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            if (init?.signal?.aborted) {
              reject(
                new DOMException('This operation was aborted', 'AbortError')
              );
            }
          })
      )
    );

    const promise = apiFetch('/test', {
      signal: controller.signal,
      timeout: 5000
    });
    const error = await captureError(promise);

    expect(error).toBeInstanceOf(DOMException);
    expect((error as DOMException).name).toBe('AbortError');
  });

  it('does not apply timeout when timeoutMs <= 0', async () => {
    const fetchMock = createFetchMock({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/test', { timeout: 0 });

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_URL}/test`,
      expect.objectContaining({ signal: undefined })
    );
  });

  it.each([
    ['GET', DEFAULT_TIMEOUT_MS],
    ['get', DEFAULT_TIMEOUT_MS],
    [undefined, DEFAULT_TIMEOUT_MS],
    ['POST', MUTATION_TIMEOUT_MS],
    ['put', MUTATION_TIMEOUT_MS],
    ['PATCH', MUTATION_TIMEOUT_MS],
    ['DELETE', MUTATION_TIMEOUT_MS]
  ])('defaultTimeoutFor(%s) resolves to %d ms', (method, expected) => {
    expect(defaultTimeoutFor(method)).toBe(expected);
  });
});

describe('apiFetch AbortSignal fallbacks', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function stubWithoutModernAbortSignal() {
    vi.stubGlobal('AbortSignal', {});
  }

  it('resolves through the manual timer fallback when AbortSignal.timeout is unavailable', async () => {
    stubWithoutModernAbortSignal();
    const fetchMock = createFetchMock({
      ok: true,
      json: () => Promise.resolve({ ok: true })
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiFetch('/test', { timeout: 5000 });

    expect(result).toEqual({ ok: true });
    const init = getCapturedInit(fetchMock);
    expect(init?.signal).toBeDefined();
    expect(init?.signal?.aborted).toBe(false);
  });

  it('aborts via the manual timer and surfaces a NetworkError when the timeout elapses', async () => {
    stubWithoutModernAbortSignal();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(
                init.signal?.reason ?? new DOMException('aborted', 'AbortError')
              );
            });
          })
      )
    );

    const error = await captureError(apiFetch('/test', { timeout: 10 }));

    expect(error).toBeInstanceOf(NetworkError);
  });

  it('manually combines a pending custom signal when AbortSignal.any is unavailable', async () => {
    stubWithoutModernAbortSignal();
    const controller = new AbortController();
    const fetchMock = createFetchMock({
      ok: true,
      json: () => Promise.resolve({ ok: true })
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiFetch('/test', {
      signal: controller.signal,
      timeout: 5000
    });

    expect(result).toEqual({ ok: true });
    expect(controller.signal.aborted).toBe(false);
  });

  it('aborts immediately when a pre-aborted custom signal is combined manually', async () => {
    stubWithoutModernAbortSignal();
    const controller = new AbortController();
    const abortReason = new DOMException('cancelled by caller', 'AbortError');
    controller.abort(abortReason);
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: RequestInit) => {
        if (init?.signal?.aborted) {
          return Promise.reject(
            init.signal.reason ?? new DOMException('aborted', 'AbortError')
          );
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          statusText: 'OK',
          headers: new Headers({ 'content-type': 'application/json' }),
          json: () => Promise.resolve({})
        } as unknown as Response);
      })
    );

    const error = await captureError(
      apiFetch('/test', { signal: controller.signal, timeout: 5000 })
    );

    expect(error).toBeInstanceOf(DOMException);
    expect((error as DOMException).name).toBe('AbortError');
  });
});

describe('apiFetchResponse', () => {
  const EXPORT_BODY = '{"formatVersion":1}';

  function stubFetchWith(response: Response) {
    const fetchMock = vi.fn<
      (...args: [string, RequestInit?]) => Promise<Response>
    >(() => Promise.resolve(response));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns the response without reading its body on 200', async () => {
    stubFetchWith(
      new Response(EXPORT_BODY, {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const response = await apiFetchResponse('/api/v1/users/me/export');

    expect(response.bodyUsed).toBe(false);
    await expect((await response.blob()).text()).resolves.toBe(EXPORT_BODY);
  });

  it('sends the bearer token to the API base url', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    const fetchMock = stubFetchWith(new Response(EXPORT_BODY));

    await apiFetchResponse('/api/v1/users/me/export');

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${API_URL}/api/v1/users/me/export`);
    expect(new Headers(init?.headers).get('Authorization')).toBe(
      `Bearer ${VALID_TEST_TOKEN}`
    );
  });

  it('throws ApiError with the error body message on 500', async () => {
    stubFetchWith(
      new Response(JSON.stringify({ message: 'Export failed' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const error = await captureError(
      apiFetchResponse('/api/v1/users/me/export')
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 500, message: 'Export failed' });
  });

  it('purges the session and notifies before throwing ApiError on 401', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    const onPurge = vi.fn();
    const unsubscribe = subscribeToSessionPurge(onPurge);
    stubFetchWith(
      new Response(JSON.stringify({ message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const error = await captureError(
      apiFetchResponse('/api/v1/users/me/export')
    );
    unsubscribe();

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
    expect(onPurge).toHaveBeenCalledOnce();
  });

  it('throws NetworkError once the given timeout elapses', async () => {
    vi.useFakeTimers();
    stubTimeoutSignalWithFakeTimers();
    stubFetchPendingUntilAbort();

    const pending = captureError(
      apiFetchResponse('/api/v1/users/me/export', { timeout: 1000 })
    );
    await vi.advanceTimersByTimeAsync(1000);

    await expect(pending).resolves.toBeInstanceOf(NetworkError);
  });

  it('rethrows the AbortError of an aborted signal', async () => {
    stubFetchPendingUntilAbort();
    const controller = new AbortController();

    const pending = captureError(
      apiFetchResponse('/api/v1/users/me/export', { signal: controller.signal })
    );
    controller.abort();

    const error = await pending;
    expect((error as DOMException).name).toBe('AbortError');
  });
});

describe('readResponseBlob', () => {
  function responseFailingToRead(reason: unknown) {
    const response = new Response('{}');
    vi.spyOn(response, 'blob').mockRejectedValue(reason);
    return response;
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the body of the response as a blob', async () => {
    const blob = await readResponseBlob(new Response('{"formatVersion":1}'));

    await expect(blob.text()).resolves.toBe('{"formatVersion":1}');
  });

  it.each([
    ['a connection drop', new TypeError('network error')],
    [
      'the timeout',
      new DOMException(
        'The operation was aborted due to timeout',
        'TimeoutError'
      )
    ]
  ])('wraps %s while reading the body in NetworkError', async (_, reason) => {
    const error = await captureError(
      readResponseBlob(responseFailingToRead(reason))
    );

    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).cause).toBe(reason);
  });

  it('rethrows the AbortError of a cancelled body read', async () => {
    const abort = new DOMException('This operation was aborted', 'AbortError');

    const error = await captureError(
      readResponseBlob(responseFailingToRead(abort))
    );

    expect(error).toBe(abort);
  });
});
