import { describe, expect, it } from 'vitest';

import { catalogStubResponse } from '../../scripts/catalogStub';
import { CATALOG_LISTINGS } from '../../scripts/sitemap/catalogListings';
import {
  LISTING_OUTCOMES,
  readPublicCatalog
} from '../../scripts/sitemap/readPublicCatalog';
import { RECORD_TYPES } from '../../src/shared/seo/recordPaths';
import { API_URL } from '../test-utils/stubFetch';
import { assertContractResponse } from './openApiContract';

const requestedPages = Object.values(RECORD_TYPES).map(
  (type) => new URL(CATALOG_LISTINGS[type].requestUrl(API_URL, 1))
);
const secondPlantPage = new URL(
  CATALOG_LISTINGS[RECORD_TYPES.plant].requestUrl(API_URL, 2)
);

describe('catalog stub', () => {
  it.each([...requestedPages, secondPlantPage])(
    'answers %s as the contract says',
    async (url) => {
      const { status, body } = catalogStubResponse(url);

      expect(status).toBe(200);
      await expect(
        assertContractResponse({
          path: url.pathname,
          method: 'GET',
          status,
          body,
          contentType: 'application/json'
        })
      ).resolves.toBeUndefined();
    }
  );

  it('lists 101 plants in two pages, one of them without a slug, and an encoded family', async () => {
    const results = await readPublicCatalog({
      apiUrl: API_URL,
      fetch: (input) => {
        const { status, body } = catalogStubResponse(new URL(String(input)));
        return Promise.resolve(Response.json(body, { status }));
      },
      wait: () => Promise.resolve()
    });

    const paths = results.map((result) =>
      result.outcome === LISTING_OUTCOMES.complete ? result.paths : []
    );
    const [plants, ...others] = paths;

    expect(plants).toHaveLength(101);
    expect(plants).toEqual(
      expect.arrayContaining([
        '/plants/stub-plant-id-001',
        '/plants/stub-plant-101'
      ])
    );
    expect(others).toEqual([
      ['/families/Stub%20Lili%C3%A1ceas'],
      ['/anomalies/stub-anomaly'],
      ['/garden-inputs/stub-garden-input']
    ]);
    expect(catalogStubResponse(secondPlantPage).body).toMatchObject({
      data: [{ slug: 'stub-plant-101' }],
      pagination: { totalPages: 2 }
    });
  });

  it('answers 404 to any other request', () => {
    expect(catalogStubResponse(new URL('/api/v1/beds', API_URL)).status).toBe(
      404
    );
  });
});
