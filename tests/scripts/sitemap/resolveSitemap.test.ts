import { describe, expect, it } from 'vitest';

import {
  resolveSitemap,
  SITEMAP_SOURCES,
  type SitemapRequest
} from '../../../scripts/sitemap/resolveSitemap';
import {
  catalogPage,
  stubCatalogSource,
  type CatalogResponder
} from '../../test-utils/stubCatalogSource';

const LISTINGS = [
  ['plants', '/api/v1/plants'],
  ['families', '/api/v1/families'],
  ['anomalies', '/api/v1/anomalies'],
  ['garden inputs', '/api/v1/garden-inputs']
] as const;

const forbidden: CatalogResponder = () => new Response('', { status: 403 });
const empty: CatalogResponder = () => catalogPage([]);

function requestWith(
  source: ReturnType<typeof stubCatalogSource>
): SitemapRequest {
  return { ...source, version: '1.3.0', keepPublishedFor: undefined };
}

describe('resolveSitemap', () => {
  it('returns the new sitemap and reports how many addresses it has', async () => {
    const { source, xml, report } = await resolveSitemap(
      requestWith(stubCatalogSource())
    );

    expect(source).toBe(SITEMAP_SOURCES.catalog);
    expect(xml.match(/<loc>/g)).toHaveLength(13);
    expect(xml).toContain(
      '<loc>https://www.mibancal.app/families/Solanaceae</loc>'
    );
    expect(report).toBe(
      'sitemap.xml with 13 addresses (fixed pages: 9, plants: 1, families: 1, anomalies: 1, garden inputs: 1)'
    );
  });

  describe.each([
    ['fails', forbidden, 'the catalog answered 403'],
    ['is empty', empty, 'the listing has no records']
  ])('when a listing %s', (_case, respond, reason) => {
    it.each(LISTINGS)('fails naming %s', async (name, path) => {
      const source = stubCatalogSource({ [path]: respond });

      await expect(resolveSitemap(requestWith(source))).rejects.toThrow(
        `- ${name}: ${reason}`
      );
    });
  });

  it.each(LISTINGS)(
    'fails when the web server cannot open a slug of %s',
    async (name, path) => {
      const source = stubCatalogSource({
        [path]: () => catalogPage([{ id: 'record-1', slug: 'a/b' }])
      });

      await expect(resolveSitemap(requestWith(source))).rejects.toThrow(
        `- ${name}: the web server cannot open these slugs, fix them in their records: a/b`
      );
    }
  );

  it('names every listing that fails with its reason', async () => {
    const source = stubCatalogSource({
      '/api/v1/plants': forbidden,
      '/api/v1/garden-inputs': empty
    });

    await expect(resolveSitemap(requestWith(source))).rejects.toThrow(
      'Cannot generate sitemap.xml:\n- plants: the catalog answered 403\n- garden inputs: the listing has no records'
    );
  });

  it('fails without the address of the catalog', async () => {
    const source = stubCatalogSource();

    await expect(
      resolveSitemap({ ...requestWith(source), apiUrl: undefined })
    ).rejects.toThrow('the VITE_API_URL variable is missing');
    expect(source.fetch).not.toHaveBeenCalled();
  });
});
