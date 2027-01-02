import { ROUTE_CATALOG } from '../../src/shared/seo/routeCatalog.ts';
import { renderSitemapXml } from '../../src/shared/seo/sitemapXml.ts';
import type { PagePreview } from '../linkPreviews/recordPreview.ts';
import { CATALOG_LISTINGS } from './catalogListings.ts';
import { ListingReadError, type CatalogSource } from './listingPage.ts';
import { readPublishedSitemap } from './publishedSitemap.ts';
import {
  LISTING_OUTCOMES,
  readPublicCatalog,
  type ListingResult
} from './readPublicCatalog.ts';

const EXCEPTION_VARIABLE = 'SITEMAP_KEEP_PUBLISHED_FOR';

export const SITEMAP_SOURCES = {
  catalog: 'catalog',
  published: 'published'
} as const;

export interface ResolvedSitemap {
  readonly source: (typeof SITEMAP_SOURCES)[keyof typeof SITEMAP_SOURCES];
  readonly xml: string;
  readonly report: string;
  readonly previews: readonly PagePreview[];
}

export interface SitemapRequest extends Omit<CatalogSource, 'apiUrl'> {
  readonly apiUrl: string | undefined;
  readonly version: string;
  readonly keepPublishedFor: string | undefined;
}

type CompleteListing = Extract<
  ListingResult,
  { readonly outcome: typeof LISTING_OUTCOMES.complete }
>;

function isComplete(result: ListingResult): result is CompleteListing {
  return result.outcome === LISTING_OUTCOMES.complete;
}

function problemOf(result: ListingResult): string[] {
  const { name } = CATALOG_LISTINGS[result.type];
  switch (result.outcome) {
    case LISTING_OUTCOMES.complete:
      return [];
    case LISTING_OUTCOMES.failed:
      return [`- ${name}: ${result.reason}`];
    case LISTING_OUTCOMES.unservable:
      return [
        `- ${name}: the web server cannot open these slugs, fix them in their records: ${result.slugs.join(', ')}`
      ];
  }
}

function summaryOf(listings: readonly CompleteListing[], fixed: number) {
  const total = listings.reduce(
    (sum, listing) => sum + listing.paths.length,
    fixed
  );
  const counts = [
    `fixed pages: ${fixed}`,
    ...listings.map(
      ({ type, paths }) => `${CATALOG_LISTINGS[type].name}: ${paths.length}`
    )
  ].join(', ');
  return `sitemap.xml with ${total} addresses (${counts})`;
}

async function keepPublishedSitemap(
  { fetch, keepPublishedFor, version }: SitemapRequest,
  problems: readonly string[]
): Promise<ResolvedSitemap> {
  const failure = [
    'Cannot generate sitemap.xml:',
    ...problems,
    `To release this version with the sitemap already in production: ${EXCEPTION_VARIABLE}=${version}`
  ].join('\n');
  if (keepPublishedFor !== version) throw new Error(failure);
  try {
    return {
      source: SITEMAP_SOURCES.published,
      xml: await readPublishedSitemap({ fetch }),
      report: [
        'sitemap.xml is not new. The published one is kept because the catalog failed:',
        ...problems
      ].join('\n'),
      previews: []
    };
  } catch (error) {
    if (!(error instanceof ListingReadError)) throw error;
    throw new Error(
      `${failure}\nThe published sitemap is not usable: ${error.message}`,
      { cause: error }
    );
  }
}

export async function resolveSitemap(
  request: SitemapRequest
): Promise<ResolvedSitemap> {
  const { apiUrl, fetch, wait } = request;
  if (!apiUrl) {
    throw new Error(
      'Cannot generate sitemap.xml: the VITE_API_URL variable is missing'
    );
  }
  const results = await readPublicCatalog({ apiUrl, fetch, wait });
  const problems = results.flatMap(problemOf);
  if (
    results.some((result) => result.outcome === LISTING_OUTCOMES.unservable)
  ) {
    throw new Error(['Cannot generate sitemap.xml:', ...problems].join('\n'));
  }
  if (problems.length > 0) return keepPublishedSitemap(request, problems);
  const listings = results.filter(isComplete);
  const fixedPages = ROUTE_CATALOG.filter((entry) => entry.inSitemap);
  return {
    source: SITEMAP_SOURCES.catalog,
    xml: renderSitemapXml(
      ROUTE_CATALOG,
      listings.flatMap((listing) => listing.paths)
    ),
    report: summaryOf(listings, fixedPages.length),
    previews: listings.flatMap((listing) => listing.previews)
  };
}
