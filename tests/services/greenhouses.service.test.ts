import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createGreenhouse,
  deleteGreenhouse,
  greenhouseEntityTag,
  updateGreenhouse
} from '../../src/services/greenhouses.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import {
  buildCreateGreenhouseRequest,
  buildGreenhouse
} from '../fixtures/locations/buildGreenhouse';
import {
  API_URL,
  JSON_HEADERS,
  lastRequest,
  stubFetchError,
  stubFetchOk,
  stubFetchSequence
} from '../test-utils/stubFetch';

const GREENHOUSES_URL = `${API_URL}/api/v1/locations/loc-1/greenhouses`;

afterEach(() => {
  vi.unstubAllGlobals();
});

async function caught(promise: Promise<unknown>): Promise<unknown> {
  return promise.catch((error: unknown) => error);
}

describe('greenhouseEntityTag', () => {
  it('quotes the greenhouse version', () => {
    expect(greenhouseEntityTag(3)).toBe('"3"');
  });
});

describe('createGreenhouse', () => {
  it('posts the exact body without If-Match', async () => {
    const body = buildCreateGreenhouseRequest();
    const created = buildGreenhouse();
    const fetchMock = stubFetchOk(created);

    const result = await createGreenhouse('loc-1', body);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(GREENHOUSES_URL);
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual(JSON_HEADERS);
    expect(JSON.parse(init?.body as string)).toEqual(body);
    expect(result).toEqual(created);
  });

  it('rejects a 409 with an ApiError that keeps its errors', async () => {
    const errors = { conflictType: 'greenhouseOverlap', greenhouseId: 'gh-2' };
    stubFetchError(409, { message: 'Conflict', errors });

    const error = await caught(
      createGreenhouse('loc-1', buildCreateGreenhouseRequest())
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect((error as ApiError).errors).toEqual(errors);
  });
});

describe('updateGreenhouse', () => {
  it('patches only the given fields with If-Match', async () => {
    const updated = buildGreenhouse({ name: 'Invernadero sur' });
    const fetchMock = stubFetchOk(updated);

    const result = await updateGreenhouse(
      'loc-1',
      'gh-1',
      { name: 'Invernadero sur' },
      '"3"'
    );

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${GREENHOUSES_URL}/gh-1`);
    expect(init?.method).toBe('PATCH');
    expect(init?.headers).toEqual({ ...JSON_HEADERS, 'If-Match': '"3"' });
    expect(JSON.parse(init?.body as string)).toEqual({
      name: 'Invernadero sur'
    });
    expect(result).toEqual(updated);
  });
});

describe('deleteGreenhouse', () => {
  it('deletes with If-Match and resolves on a 204', async () => {
    const fetchMock = stubFetchSequence({
      ok: true,
      status: 204,
      body: undefined,
      headers: { 'content-length': '0' }
    });

    await expect(
      deleteGreenhouse('loc-1', 'gh-1', '"3"')
    ).resolves.toBeUndefined();

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${GREENHOUSES_URL}/gh-1`);
    expect(init?.method).toBe('DELETE');
    expect(init?.headers).toEqual({ ...JSON_HEADERS, 'If-Match': '"3"' });
    expect(init?.body).toBeUndefined();
  });
});
