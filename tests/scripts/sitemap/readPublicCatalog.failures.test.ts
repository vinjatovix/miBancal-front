import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  LISTING_OUTCOMES,
  readPublicCatalog
} from '../../../scripts/sitemap/readPublicCatalog';
import {
  stubFetchPendingUntilAbort,
  stubTimeoutSignalWithFakeTimers
} from '../../test-utils/fakeTimeoutSignal';
import {
  catalogPage,
  stubCatalogSource,
  type CatalogResponder
} from '../../test-utils/stubCatalogSource';

const PLANTS = '/api/v1/plants';
const FAMILIES = '/api/v1/families';
const ANOMALIES = '/api/v1/anomalies';
const GARDEN_INPUTS = '/api/v1/garden-inputs';
const PLANT_PAGE = [{ id: 'plant-1', slug: 'tomate' }];

async function readListing(path: string, respond: CatalogResponder) {
  const source = stubCatalogSource({ [path]: respond });
  const results = await readPublicCatalog(source);
  const position = [PLANTS, FAMILIES, ANOMALIES, GARDEN_INPUTS].indexOf(path);
  return { result: results[position], source };
}

function networkFailure(): Promise<Response> {
  return Promise.reject(
    new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } })
  );
}

const status = (code: number) => () => new Response('', { status: code });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('readPublicCatalog retries', () => {
  it.each([
    ['a network failure', networkFailure],
    ['a 429', status(429)],
    ['a 503', status(503)]
  ])('reads the page again after %s', async (_case, fail) => {
    const respond = vi
      .fn<CatalogResponder>(() => catalogPage(PLANT_PAGE))
      .mockImplementationOnce(fail)
      .mockImplementationOnce(fail);

    const { result, source } = await readListing(PLANTS, respond);

    expect(result.outcome).toBe(LISTING_OUTCOMES.complete);
    expect(source.wait.mock.calls).toEqual([[2_000], [5_000]]);
  });

  it.each([
    ['a network failure', networkFailure, 'network failure (ECONNREFUSED)'],
    ['a 500', status(500), 'the catalog answered 500']
  ])('fails after three attempts with %s', async (_case, fail, reason) => {
    const { result, source } = await readListing(PLANTS, fail);

    expect(result).toMatchObject({ outcome: LISTING_OUTCOMES.failed, reason });
    expect(source.requestsTo(PLANTS)).toHaveLength(3);
  });

  it.each([204, 401, 404])('fails at once with a %i', async (code) => {
    const { result, source } = await readListing(
      PLANTS,
      () => new Response(null, { status: code })
    );

    expect(result).toMatchObject({
      outcome: LISTING_OUTCOMES.failed,
      reason: `the catalog answered ${code}`
    });
    expect(source.requestsTo(PLANTS)).toHaveLength(1);
    expect(source.wait).not.toHaveBeenCalled();
  });

  it('stops waiting for a page after 30 seconds', async () => {
    vi.useFakeTimers();
    stubTimeoutSignalWithFakeTimers();
    const pending = stubFetchPendingUntilAbort();
    const reading = readPublicCatalog({
      ...stubCatalogSource(),
      fetch: (input, init) => pending(String(input), init)
    });

    await vi.advanceTimersByTimeAsync(29_999);
    expect(pending).toHaveBeenCalledTimes(4);
    await vi.advanceTimersByTimeAsync(60_001);

    const [plants] = await reading;
    expect(plants).toMatchObject({
      outcome: LISTING_OUTCOMES.failed,
      reason: 'no response in 30 s'
    });
    expect(pending).toHaveBeenCalledTimes(12);
  });
});

describe('readPublicCatalog when the total does not match', () => {
  const secondPlant = { id: 'plant-2', slug: 'ajo' };

  it('reads the listing again when the total changes between pages', async () => {
    const totals = [2, 3, 2, 2];
    const respond = vi.fn<CatalogResponder>((page) =>
      catalogPage(page === 1 ? PLANT_PAGE : [secondPlant], {
        totalPages: 2,
        totalItems: totals.shift()
      })
    );

    const { result } = await readListing(PLANTS, respond);

    expect(result).toMatchObject({
      outcome: LISTING_OUTCOMES.complete,
      paths: ['/plants/ajo', '/plants/tomate']
    });
    expect(respond.mock.calls).toEqual([[1], [2], [1], [2]]);
  });

  it('fails after three readings with a repeated record', async () => {
    const { result, source } = await readListing(PLANTS, () =>
      catalogPage(PLANT_PAGE, { totalPages: 2, totalItems: 2 })
    );

    expect(result).toMatchObject({
      outcome: LISTING_OUTCOMES.failed,
      reason: 'the number of records does not match after 3 reads'
    });
    expect(source.requestsTo(PLANTS)).toHaveLength(6);
  });
});

describe('readPublicCatalog with records that cannot be listed', () => {
  it('names every slug that the web server cannot open', async () => {
    const slugs = ['a/b', 'rosa.x', '.', '..', 'New'];
    const { result } = await readListing(PLANTS, () =>
      catalogPage([
        ...slugs.map((slug) => ({ id: `id-${slug.length}-${slug}`, slug })),
        ...PLANT_PAGE
      ])
    );

    expect(result).toMatchObject({
      outcome: LISTING_OUTCOMES.unservable,
      slugs
    });
  });

  it.each([PLANTS, FAMILIES, ANOMALIES, GARDEN_INPUTS])(
    'fails when a record of %s has no slug',
    async (path) => {
      const { result } = await readListing(path, () =>
        catalogPage([{ id: 'record-9' }])
      );

      expect(result).toMatchObject({
        outcome: LISTING_OUTCOMES.failed,
        reason: 'records without a slug: record-9'
      });
    }
  );

  it('names every record whose slug is missing, null or empty', async () => {
    const { result } = await readListing(PLANTS, () =>
      catalogPage([
        { id: 'plant-7' },
        { id: 'plant-8', slug: null },
        { id: 'plant-9', slug: '' },
        ...PLANT_PAGE
      ])
    );

    expect(result).toMatchObject({
      outcome: LISTING_OUTCOMES.failed,
      reason: 'records without a slug: plant-7, plant-8, plant-9'
    });
  });

  it('names the slug that cannot be opened when another record has no slug', async () => {
    const { result } = await readListing(FAMILIES, () =>
      catalogPage([{ id: 'family-9' }, { id: 'family-1', slug: 'a/b' }])
    );

    expect(result).toMatchObject({
      outcome: LISTING_OUTCOMES.unservable,
      slugs: ['a/b']
    });
  });

  it('accepts slugs that only need encoding', async () => {
    const { result } = await readListing(FAMILIES, () =>
      catalogPage([
        { id: 'family-1', slug: 'Liliáceas & co.' },
        { id: 'family-2', slug: 'newton?' }
      ])
    );

    expect(result).toMatchObject({
      outcome: LISTING_OUTCOMES.complete,
      paths: ['/families/Lili%C3%A1ceas%20%26%20co.', '/families/newton%3F']
    });
  });

  it.each([
    ['no records', () => catalogPage([]), 'the listing has no records'],
    [
      'a body that is not JSON',
      () => new Response('<html>'),
      'the response has an invalid format'
    ],
    [
      'a body without pagination',
      () => Response.json({ data: PLANT_PAGE }),
      'the response has an invalid format'
    ],
    [
      'a record without an id',
      () => catalogPage([{ slug: 'x' }]),
      'the response has an invalid format'
    ],
    [
      'a record with an empty id',
      () => catalogPage([{ id: '', slug: 'x' }]),
      'the response has an invalid format'
    ],
    [
      'a slug that is not text',
      () => catalogPage([{ id: 'family-1', slug: 5 }]),
      'the response has an invalid format'
    ],
    [
      'a total that is not a number',
      () =>
        Response.json({
          data: PLANT_PAGE,
          pagination: { totalPages: 1, totalItems: '1' }
        }),
      'the response has an invalid format'
    ]
  ])('fails with %s', async (_case, respond, reason) => {
    const { result } = await readListing(FAMILIES, respond);

    expect(result).toMatchObject({ outcome: LISTING_OUTCOMES.failed, reason });
  });
});
