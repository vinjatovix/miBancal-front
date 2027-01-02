import { describe, expect, it } from 'vitest';

import {
  resolveSitemap,
  SITEMAP_SOURCES,
  type SitemapRequest
} from '../../../scripts/sitemap/resolveSitemap';
import {
  PUBLISHED_SITEMAP,
  PUBLISHED_SITEMAP_URL
} from '../../test-utils/publishedSitemap';
import {
  catalogPage,
  stubCatalogSource,
  type CatalogResponder
} from '../../test-utils/stubCatalogSource';

const VERSION = '1.3.0';
const PLANTS = '/api/v1/plants';
const FAMILIES = '/api/v1/families';
const PLANTS_FAILURE = '- plants: the catalog answered 403';

const forbidden: CatalogResponder = () => new Response('', { status: 403 });
const empty: CatalogResponder = () => catalogPage([]);
const unservable: CatalogResponder = () =>
  catalogPage([{ id: 'record-1', slug: 'a/b' }]);

function resolveWith(
  responders: Readonly<Record<string, CatalogResponder>>,
  options: Partial<SitemapRequest> = {},
  published: CatalogResponder = () => new Response(PUBLISHED_SITEMAP)
) {
  const source = stubCatalogSource({
    ...responders,
    '/sitemap.xml': published
  });
  const result = resolveSitemap({
    ...source,
    version: VERSION,
    keepPublishedFor: VERSION,
    ...options
  });
  const readPublished = () =>
    source.fetch.mock.calls.some(([url]) => url === PUBLISHED_SITEMAP_URL);
  return { readPublished, result };
}

describe('resolveSitemap with the exception for this version', () => {
  it('ignores the exception when the catalog is complete', async () => {
    const { readPublished, result } = resolveWith({});

    await expect(result).resolves.toMatchObject({
      source: SITEMAP_SOURCES.catalog,
      xml: expect.stringContaining('/plants/tomate</loc>')
    });
    expect(readPublished()).toBe(false);
  });

  it.each([
    ['fails', forbidden, PLANTS_FAILURE],
    ['is empty', empty, '- plants: the listing has no records']
  ])(
    'keeps the published sitemap and warns when a listing %s',
    async (_case, respond, problem) => {
      const { result } = resolveWith({ [PLANTS]: respond });

      await expect(result).resolves.toEqual({
        source: SITEMAP_SOURCES.published,
        xml: PUBLISHED_SITEMAP,
        report: `sitemap.xml is not new. The published one is kept because the catalog failed:\n${problem}`,
        previews: []
      });
    }
  );

  it.each([
    ['a slug cannot be opened', { [FAMILIES]: unservable }],
    [
      'a slug cannot be opened and another listing fails',
      { [FAMILIES]: unservable, [PLANTS]: forbidden }
    ]
  ])('fails when %s', async (_case, responders) => {
    const { readPublished, result } = resolveWith(responders);
    const error = await result.catch((reason: unknown) => String(reason));

    expect(error).toContain('- families: the web server cannot open');
    expect(error).not.toContain('SITEMAP_KEEP_PUBLISHED_FOR');
    expect(readPublished()).toBe(false);
  });

  it('fails without the address of the catalog', async () => {
    const { readPublished, result } = resolveWith({}, { apiUrl: undefined });

    await expect(result).rejects.toThrow(
      'the VITE_API_URL variable is missing'
    );
    expect(readPublished()).toBe(false);
  });

  it('fails with both reasons when the published sitemap is not valid', async () => {
    const { result } = resolveWith(
      { [PLANTS]: forbidden },
      {},
      () => new Response('', { status: 404 })
    );
    const error = await result.catch((reason: unknown) => String(reason));

    expect(error).toContain(PLANTS_FAILURE);
    expect(error).toContain(`SITEMAP_KEEP_PUBLISHED_FOR=${VERSION}`);
    expect(error).toContain(
      `The published sitemap is not usable: ${PUBLISHED_SITEMAP_URL} answered 404`
    );
  });
});

describe('resolveSitemap without the exception for this version', () => {
  it.each([undefined, '', '1.2.0', 'true'])(
    'fails and says how to activate it when it is %j',
    async (keepPublishedFor) => {
      const { readPublished, result } = resolveWith(
        { [PLANTS]: forbidden },
        { keepPublishedFor }
      );
      const error = await result.catch((reason: unknown) => String(reason));

      expect(error).toContain(PLANTS_FAILURE);
      expect(error).toContain(`SITEMAP_KEEP_PUBLISHED_FOR=${VERSION}`);
      expect(readPublished()).toBe(false);
    }
  );
});
