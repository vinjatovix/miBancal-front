import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as api from '../../src/services/api';
import {
  DEFAULT_TIMEOUT_MS,
  MUTATION_TIMEOUT_MS
} from '../../src/services/requestSignal';
import {
  changeUserRoles,
  exportPersonalData,
  lookupUser,
  requestAccountDeletion
} from '../../src/services/users.service';
import {
  AUTH_TOKEN_STORAGE_KEY,
  clearStoredToken,
  setStoredToken
} from '../../src/shared/auth/session';
import { ApiError } from '../../src/shared/errors/ApiError';
import { NetworkError } from '../../src/shared/errors/NetworkError';
import { UnexpectedResponseBodyError } from '../../src/shared/errors/UnexpectedResponseBodyError';
import type { UserRole } from '../../src/types/auth';
import type { ChangeUserRolesRequest } from '../../src/types/users';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { buildPersonalDataExport } from '../fixtures/users/personalDataExport';
import {
  stubFetchPendingUntilAbort,
  stubTimeoutSignalWithFakeTimers
} from '../test-utils/fakeTimeoutSignal';
import { API_URL } from '../test-utils/stubFetch';

vi.mock('../../src/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/services/api')>()),
  apiFetchWithMeta: vi.fn()
}));

describe('users.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('performs lookupUser by email', async () => {
    const mockData = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      username: 'test',
      email: 'test@example.com',
      roles: ['user'] as UserRole[]
    };
    vi.mocked(api.apiFetchWithMeta).mockResolvedValue({
      data: mockData,
      etag: '"1"'
    });

    const result = await lookupUser({ email: 'test@example.com' });

    expect(api.apiFetchWithMeta).toHaveBeenCalledWith(
      '/api/v1/users/lookup?email=test%40example.com'
    );
    expect(result).toEqual({ user: mockData, etag: '"1"' });
  });

  it('performs lookupUser by username', async () => {
    const mockData = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      username: 'hortelano',
      email: 'hortelano@example.com',
      roles: ['user'] as UserRole[]
    };
    vi.mocked(api.apiFetchWithMeta).mockResolvedValue({
      data: mockData,
      etag: '"1"'
    });

    const result = await lookupUser({ username: 'hortelano' });

    expect(api.apiFetchWithMeta).toHaveBeenCalledWith(
      '/api/v1/users/lookup?username=hortelano'
    );
    expect(result).toEqual({ user: mockData, etag: '"1"' });
  });

  it('throws an error when lookupUser response lacks ETag', async () => {
    const mockData = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      username: 'test',
      email: 'test@example.com',
      roles: ['user'] as UserRole[]
    };
    vi.mocked(api.apiFetchWithMeta).mockResolvedValue({
      data: mockData,
      etag: null
    });

    const action = lookupUser({ email: 'test@example.com' });

    await expect(action).rejects.toThrow('ETag missing');
  });

  it('applies admin role delta via changeUserRoles', async () => {
    const mockData = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      roles: ['admin', 'user'] as UserRole[],
      metadata: {
        createdAt: '2026-10-18T12:00:00Z',
        createdBy: 'admin',
        updatedAt: '2026-10-18T12:00:00Z',
        updatedBy: 'admin'
      }
    };
    vi.mocked(api.apiFetchWithMeta).mockResolvedValue({
      data: mockData,
      etag: '"2"'
    });
    const delta: ChangeUserRolesRequest = { add: ['admin'] };

    const result = await changeUserRoles(
      '550e8400-e29b-41d4-a716-446655440000',
      delta,
      '"1"'
    );

    expect(api.apiFetchWithMeta).toHaveBeenCalledWith(
      '/api/v1/users/550e8400-e29b-41d4-a716-446655440000/roles',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify(delta),
        headers: { 'If-Match': '"1"' }
      })
    );
    expect(result).toEqual({ userRoles: mockData, etag: '"2"' });
  });

  it('applies collaborator role delta via changeUserRoles', async () => {
    const mockData = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      roles: ['collaborator', 'user'] as UserRole[],
      metadata: {
        createdAt: '2026-10-18T12:00:00Z',
        createdBy: 'admin',
        updatedAt: '2026-10-18T12:00:00Z',
        updatedBy: 'admin'
      }
    };
    vi.mocked(api.apiFetchWithMeta).mockResolvedValue({
      data: mockData,
      etag: '"2"'
    });
    const delta: ChangeUserRolesRequest = { add: ['collaborator'] };

    const result = await changeUserRoles(
      '550e8400-e29b-41d4-a716-446655440000',
      delta,
      '"1"'
    );

    expect(api.apiFetchWithMeta).toHaveBeenCalledWith(
      '/api/v1/users/550e8400-e29b-41d4-a716-446655440000/roles',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify(delta),
        headers: { 'If-Match': '"1"' }
      })
    );
    expect(result).toEqual({ userRoles: mockData, etag: '"2"' });
  });

  it('throws an error when changeUserRoles response lacks ETag', async () => {
    const mockData = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      roles: ['user'] as UserRole[],
      metadata: {
        createdAt: '2026-10-18T12:00:00Z',
        createdBy: 'admin',
        updatedAt: '2026-10-18T12:00:00Z',
        updatedBy: 'admin'
      }
    };
    vi.mocked(api.apiFetchWithMeta).mockResolvedValue({
      data: mockData,
      etag: null
    });
    const delta: ChangeUserRolesRequest = { add: ['admin'] };

    const action = changeUserRoles(
      '550e8400-e29b-41d4-a716-446655440000',
      delta,
      '"1"'
    );

    await expect(action).rejects.toThrow('ETag missing');
  });
});

function stubFetchResolving(response: Response) {
  const fetchMock = vi.fn<
    (url: string, init?: RequestInit) => Promise<Response>
  >(() => Promise.resolve(response));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('exportPersonalData', () => {
  const EXPORT_PATH = '/api/v1/users/me/export';
  const SERVER_FILE_NAME = 'agro-data-export-2026-12-10.json';
  const DAY_OTHER_THAN_SERVER_FILE_DATE = new Date('2027-03-01T12:00:00.000Z');

  function exportResponse(body: string, headers: HeadersInit = {}) {
    return new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...headers }
    });
  }

  afterEach(() => {
    clearStoredToken();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('requests GET /api/v1/users/me/export without query nor body', async () => {
    const fetchMock = stubFetchResolving(
      exportResponse(JSON.stringify(buildPersonalDataExport()))
    );

    await exportPersonalData();

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${API_URL}${EXPORT_PATH}`);
    expect(init?.method).toBe('GET');
    expect(init?.body).toBeUndefined();
  });

  it('returns the very blob of the response and the server file name', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(DAY_OTHER_THAN_SERVER_FILE_DATE);
    const response = exportResponse(JSON.stringify(buildPersonalDataExport()), {
      'Content-Disposition': `attachment; filename="${SERVER_FILE_NAME}"`
    });
    const receivedBlob = new Blob([JSON.stringify(buildPersonalDataExport())]);
    vi.spyOn(response, 'blob').mockResolvedValue(receivedBlob);
    stubFetchResolving(response);

    const file = await exportPersonalData();

    expect(file.blob).toBe(receivedBlob);
    expect(file.fileName).toBe(SERVER_FILE_NAME);
  });

  it('keeps the received bytes untouched', async () => {
    const body = `{ "formatVersion" : 1,\n  "exportedAt": "2026-12-10T10:15:00.000Z" }`;
    stubFetchResolving(exportResponse(body));

    const file = await exportPersonalData();

    await expect(file.blob.text()).resolves.toBe(body);
  });

  it('falls back to the UTC day when the header is not exposed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T23:30:00-05:00'));
    stubFetchResolving(
      exportResponse(JSON.stringify(buildPersonalDataExport()))
    );

    const file = await exportPersonalData();

    expect(file.fileName).toBe('agro-data-export-2026-12-11.json');
  });

  it('returns an object with an unknown format version as it is', async () => {
    const body = JSON.stringify({ formatVersion: 2, somethingNew: [] });
    stubFetchResolving(exportResponse(body));

    const file = await exportPersonalData();

    await expect(file.blob.text()).resolves.toBe(body);
  });

  it('waits up to the mutation timeout instead of the default one', async () => {
    vi.useFakeTimers();
    stubTimeoutSignalWithFakeTimers();
    stubFetchPendingUntilAbort();
    let settled = false;

    const pending = exportPersonalData()
      .catch((error: unknown) => error)
      .finally(() => {
        settled = true;
      });
    await vi.advanceTimersByTimeAsync(DEFAULT_TIMEOUT_MS);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(MUTATION_TIMEOUT_MS - DEFAULT_TIMEOUT_MS);

    await expect(pending).resolves.toBeInstanceOf(NetworkError);
  });

  it.each([
    ['an empty body', ''],
    ['a text that is not json', 'not json'],
    ['an array', '[]'],
    ['null', 'null']
  ])(
    'throws UnexpectedResponseBodyError without the received text for %s',
    async (_, body) => {
      stubFetchResolving(exportResponse(body));

      const error = await exportPersonalData().catch(
        (caught: unknown) => caught
      );

      expect(error).toBeInstanceOf(UnexpectedResponseBodyError);
      expect((error as Error).message).toBe('Unexpected response body');
    }
  );

  it('throws ApiError with the error body message on 500', async () => {
    stubFetchResolving(
      new Response(JSON.stringify({ message: 'Export failed' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const error = await exportPersonalData().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 500, message: 'Export failed' });
  });

  it('throws ApiError 401 after purging the stored token', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    stubFetchResolving(
      new Response(JSON.stringify({ message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const error = await exportPersonalData().catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 401 });
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('throws NetworkError when fetch fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))
    );

    const error = await exportPersonalData().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(NetworkError);
  });

  it('throws NetworkError when the body cannot be read', async () => {
    const response = exportResponse(JSON.stringify(buildPersonalDataExport()));
    vi.spyOn(response, 'blob').mockRejectedValue(
      new TypeError('network error')
    );
    stubFetchResolving(response);

    const error = await exportPersonalData().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(NetworkError);
  });

  it('forwards the given abort signal', async () => {
    stubFetchPendingUntilAbort();
    const controller = new AbortController();

    const pending = exportPersonalData(controller.signal).catch(
      (error: unknown) => error
    );
    controller.abort();

    await expect(pending).resolves.toMatchObject({ name: 'AbortError' });
  });
});

describe('requestAccountDeletion', () => {
  const DELETION_PATH = '/api/v1/users/me';

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requests DELETE /api/v1/users/me without body nor If-Match header', async () => {
    const fetchMock = stubFetchResolving(new Response(null, { status: 202 }));

    await requestAccountDeletion();

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${API_URL}${DELETION_PATH}`);
    expect(init?.method).toBe('DELETE');
    expect(init?.body).toBeUndefined();
    expect(init?.headers).not.toHaveProperty('If-Match');
  });

  it('throws ApiError with the error body message on 500', async () => {
    stubFetchResolving(
      new Response(JSON.stringify({ message: 'Internal Server Error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const error = await requestAccountDeletion().catch(
      (caught: unknown) => caught
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 500,
      message: 'Internal Server Error'
    });
  });
});
