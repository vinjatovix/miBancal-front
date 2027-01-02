import { toAbsoluteUrl, toCanonicalUrl } from './canonicalUrl.ts';
import type { RouteCatalogEntry } from './routeCatalog.ts';

const XML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
};

export function escapeXml(value: string): string {
  return value.replaceAll(/[&<>"']/g, (character) => XML_ESCAPES[character]);
}

function toUrlElement(location: string): string {
  return `  <url>\n    <loc>${escapeXml(location)}</loc>\n  </url>`;
}

export function renderSitemapXml(
  catalog: readonly RouteCatalogEntry[],
  recordPaths: readonly string[]
): string {
  const locations = new Set([
    ...catalog
      .filter((entry) => entry.inSitemap)
      .map((entry) => toCanonicalUrl(entry.pattern)),
    ...recordPaths.map((path) => toAbsoluteUrl(path))
  ]);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...locations].map(toUrlElement),
    '</urlset>',
    ''
  ].join('\n');
}
