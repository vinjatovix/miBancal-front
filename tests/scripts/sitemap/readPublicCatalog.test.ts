import { describe, expect, it } from 'vitest';

import {
  LISTING_OUTCOMES,
  readPublicCatalog
} from '../../../scripts/sitemap/readPublicCatalog';
import { RECORD_TYPES } from '../../../src/shared/seo/recordPaths';
import {
  catalogPage,
  stubCatalogSource
} from '../../test-utils/stubCatalogSource';

describe('readPublicCatalog', () => {
  it('lists the addresses of every page, sorted and without duplicates', async () => {
    const pages = [
      [
        { id: 'plant-3', slug: 'tomate' },
        { id: 'plant-1', slug: null }
      ],
      [
        { id: 'plant-2', slug: 'Ajo negro' },
        { id: 'plant-4', slug: 'tomate' },
        { id: 'plant-5', slug: '' }
      ]
    ];
    const source = stubCatalogSource({
      '/api/v1/plants': (page) =>
        catalogPage(pages[page - 1], { totalPages: 2, totalItems: 5 })
    });

    const results = await readPublicCatalog(source);

    expect(results).toEqual([
      {
        outcome: LISTING_OUTCOMES.complete,
        type: RECORD_TYPES.plant,
        paths: [
          '/plants/Ajo%20negro',
          '/plants/plant-1',
          '/plants/plant-5',
          '/plants/tomate'
        ]
      },
      {
        outcome: LISTING_OUTCOMES.complete,
        type: RECORD_TYPES.family,
        paths: ['/families/Solanaceae']
      },
      {
        outcome: LISTING_OUTCOMES.complete,
        type: RECORD_TYPES.anomaly,
        paths: ['/anomalies/pulgon']
      },
      {
        outcome: LISTING_OUTCOMES.complete,
        type: RECORD_TYPES.gardenInput,
        paths: ['/garden-inputs/purin']
      }
    ]);
    expect(source.requestsTo('/api/v1/plants')).toHaveLength(2);
    expect(source.fetch).toHaveBeenCalledTimes(5);
  });

  it('reads the catalog without credentials', async () => {
    const source = stubCatalogSource();

    await readPublicCatalog(source);

    expect(source.fetch).toHaveBeenCalledTimes(4);
    for (const [, init] of source.fetch.mock.calls) {
      expect(new Headers(init?.headers).has('Authorization')).toBe(false);
    }
  });
});
