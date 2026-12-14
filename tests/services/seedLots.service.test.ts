import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createSeedLot,
  deleteSeedLot,
  getAllSeedLotsByPlant,
  getSeedLot,
  getSeedLotPage,
  seedLotEntityTag,
  updateSeedLot
} from '../../src/services/seedLots.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../src/shared/errors/PreconditionFailedError';
import type {
  CreateSeedLot,
  UpdateSeedLot
} from '../../src/types/SeedLot/SeedLot';
import {
  buildSeedLot,
  SEED_LOT_ID,
  SEED_LOT_PLANT_ID
} from '../fixtures/seedLots/buildSeedLot';
import { buildSeedLotPage } from '../fixtures/seedLots/buildSeedLotPage';
import {
  API_URL,
  JSON_HEADERS,
  lastRequest,
  okResponse,
  requestUrls,
  stubFetchError,
  stubFetchOk,
  stubFetchSequence
} from '../test-utils/stubFetch';

const SEED_LOTS_URL = `${API_URL}/api/v1/seed-lots`;

afterEach(() => {
  vi.unstubAllGlobals();
});

async function caught(promise: Promise<unknown>): Promise<unknown> {
  return promise.catch((error: unknown) => error);
}

describe('seedLotEntityTag', () => {
  it('quotes the seed lot version', () => {
    const tag = seedLotEntityTag(buildSeedLot({ version: 5 }));

    expect(tag).toBe('"5"');
  });
});

describe('getSeedLotPage', () => {
  it('requests the exact list URL without filters', async () => {
    const page = buildSeedLotPage([buildSeedLot()]);
    const fetchMock = stubFetchOk(page);

    const result = await getSeedLotPage({
      page: 1,
      limit: 20
    });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(
      `${SEED_LOTS_URL}?pagination[page]=1&pagination[limit]=20`
    );
    expect(init).toEqual({ headers: JSON_HEADERS });
    expect(result).toEqual(page);
  });

  it('requests the exact list URL with plantId filter', async () => {
    const page = buildSeedLotPage([buildSeedLot()]);
    const fetchMock = stubFetchOk(page);

    const result = await getSeedLotPage({
      plantId: SEED_LOT_PLANT_ID,
      page: 2,
      limit: 20
    });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(
      `${SEED_LOTS_URL}?filter[plantId][eq]=${SEED_LOT_PLANT_ID}&pagination[page]=2&pagination[limit]=20`
    );
    expect(init).toEqual({ headers: JSON_HEADERS });
    expect(result).toEqual(page);
  });

  it('rejects with ApiError on a 400', async () => {
    stubFetchError(400, { errors: { filter: 'invalid' } });

    const error = await caught(getSeedLotPage({ page: 1, limit: 20 }));

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).errors).toEqual({ filter: 'invalid' });
  });
});

describe('getSeedLot', () => {
  it('reads the full seed lot', async () => {
    const lot = buildSeedLot();
    const fetchMock = stubFetchOk(lot);

    const result = await getSeedLot(SEED_LOT_ID);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${SEED_LOTS_URL}/${SEED_LOT_ID}`);
    expect(init).toEqual({ headers: JSON_HEADERS });
    expect(result).toEqual(lot);
  });

  it('rejects with ApiError on a 404', async () => {
    stubFetchError(404, { message: 'Not found' });

    const error = await caught(getSeedLot(SEED_LOT_ID));

    expect((error as ApiError).status).toBe(404);
  });
});

describe('createSeedLot', () => {
  it('posts the request body as given', async () => {
    const input: CreateSeedLot = {
      id: SEED_LOT_ID,
      plantId: SEED_LOT_PLANT_ID,
      variety: 'Maravilla',
      origin: 'purchased'
    };
    const created = buildSeedLot(input);
    const fetchMock = stubFetchOk(created);

    const result = await createSeedLot(input);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(SEED_LOTS_URL);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(init?.body as string)).toEqual(input);
    expect(result).toEqual(created);
  });

  it.each([
    [400, { errors: { plantId: 'Plant not found' } }],
    [409, { message: 'Conflict' }]
  ])('rejects with ApiError on a %s', async (status, body) => {
    stubFetchError(status, body);

    const error = await caught(
      createSeedLot({
        id: SEED_LOT_ID,
        plantId: SEED_LOT_PLANT_ID,
        origin: 'purchased'
      })
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(status);
  });
});

describe('updateSeedLot', () => {
  it('patches the seed lot with If-Match from its version', async () => {
    const updated = buildSeedLot({ version: 2, variety: 'Nueva variedad' });
    const patch: UpdateSeedLot = { variety: 'Nueva variedad' };
    const fetchMock = stubFetchOk(updated);

    const result = await updateSeedLot(buildSeedLot({ version: 1 }), patch);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${SEED_LOTS_URL}/${SEED_LOT_ID}`);
    expect(init?.method).toBe('PATCH');
    expect(init?.headers).toEqual({ ...JSON_HEADERS, 'If-Match': '"1"' });
    expect(JSON.parse(init?.body as string)).toEqual(patch);
    expect(result).toEqual(updated);
  });

  it('rejects with PreconditionFailedError on a 412', async () => {
    stubFetchError(412, { message: 'Precondition failed' });

    const error = await caught(
      updateSeedLot(buildSeedLot(), { variety: 'Cambio' })
    );

    expect(error).toBeInstanceOf(PreconditionFailedError);
  });
});

describe('deleteSeedLot', () => {
  it('deletes the seed lot with If-Match from its version', async () => {
    const fetchMock = stubFetchOk(undefined, { 'content-length': '0' });

    await deleteSeedLot(buildSeedLot({ version: 4 }));

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${SEED_LOTS_URL}/${SEED_LOT_ID}`);
    expect(init?.method).toBe('DELETE');
    expect(init?.headers).toEqual({ ...JSON_HEADERS, 'If-Match': '"4"' });
    expect(init?.body).toBeUndefined();
  });

  it.each([
    [404, ApiError],
    [412, PreconditionFailedError]
  ])('rejects on a %s', async (status, errorClass) => {
    stubFetchError(status, { message: 'error' });

    const error = await caught(deleteSeedLot(buildSeedLot()));

    expect(error).toBeInstanceOf(errorClass);
  });
});

describe('getAllSeedLotsByPlant', () => {
  it('requests all pages of 100 items filtering by plantId', async () => {
    const lot1 = buildSeedLot({ id: '11111111-1111-4111-8111-111111111111' });
    const lot2 = buildSeedLot({ id: '22222222-2222-4222-8222-222222222222' });
    const page1 = buildSeedLotPage([lot1], {
      page: 1,
      totalPages: 2,
      totalItems: 2
    });
    const page2 = buildSeedLotPage([lot2], {
      page: 2,
      totalPages: 2,
      totalItems: 2
    });

    const fetchMock = stubFetchSequence(okResponse(page1), okResponse(page2));

    const result = await getAllSeedLotsByPlant(SEED_LOT_PLANT_ID);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestUrls(fetchMock)).toEqual([
      `${SEED_LOTS_URL}?filter[plantId][eq]=${SEED_LOT_PLANT_ID}&pagination[page]=1&pagination[limit]=100`,
      `${SEED_LOTS_URL}?filter[plantId][eq]=${SEED_LOT_PLANT_ID}&pagination[page]=2&pagination[limit]=100`
    ]);
    expect(result).toEqual([lot1, lot2]);
  });
});
