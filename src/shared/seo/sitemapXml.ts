import { toCanonicalUrl } from './canonicalUrl.ts';
import type { RouteCatalogEntry } from './routeCatalog.ts';

const XML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
};

function escapeXml(value: string): string {
  return value.replaceAll(/[&<>"']/g, (character) => XML_ESCAPES[character]);
}

function toUrlElement(entry: RouteCatalogEntry): string {
  const loc = escapeXml(toCanonicalUrl(entry.pattern));
  return `  <url>\n    <loc>${loc}</loc>\n  </url>`;
}

export function renderSitemapXml(
  catalog: readonly RouteCatalogEntry[]
): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...catalog.filter((entry) => entry.inSitemap).map(toUrlElement),
    '</urlset>',
    ''
  ].join('\n');
}
