import { describe, expect, it } from 'vitest';

import { toCanonicalUrl } from '../../../src/shared/seo/canonicalUrl';
import {
  ROUTE_CATALOG,
  type RouteCatalogEntry
} from '../../../src/shared/seo/routeCatalog';
import { renderSitemapXml } from '../../../src/shared/seo/sitemapXml';

function locsOf(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, loc]) => loc);
}

describe('renderSitemapXml', () => {
  const recordPaths = [
    '/plants/Ajo%20negro',
    '/families/Lili%C3%A1ceas',
    "/anomalies/l'oidi",
    '/plants/Ajo%20negro'
  ];
  const xml = renderSitemapXml(ROUTE_CATALOG, recordPaths);

  it('declares the XML prolog and the sitemap namespace', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    );
  });

  it('lists the fixed routes in catalog order before the records, without duplicates', () => {
    const expected = ROUTE_CATALOG.filter((entry) => entry.inSitemap).map(
      (entry) => toCanonicalUrl(entry.pattern)
    );

    expect(expected).toHaveLength(9);
    expect(locsOf(xml)).toEqual([
      ...expected,
      'https://www.mibancal.app/plants/Ajo%20negro',
      'https://www.mibancal.app/families/Lili%C3%A1ceas',
      'https://www.mibancal.app/anomalies/l&apos;oidi'
    ]);
  });

  it('omits the last modification date', () => {
    expect(xml).not.toContain('<lastmod>');
  });

  it('escapes XML special characters in the locations', () => {
    const entry = {
      ...ROUTE_CATALOG[0],
      pattern: '/a&b<c>',
      inSitemap: true
    } as RouteCatalogEntry;

    const escaped = renderSitemapXml([entry], []);

    expect(escaped).toContain('&amp;');
    expect(escaped).toContain('&lt;');
    expect(escaped).toContain('&gt;');
    expect(escaped).not.toContain('a&b');
  });
});
