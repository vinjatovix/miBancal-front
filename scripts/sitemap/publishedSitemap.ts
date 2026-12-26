import { toAbsoluteUrl } from '../../src/shared/seo/canonicalUrl.ts';
import { RECORD_TYPES } from '../../src/shared/seo/recordPaths.ts';
import { CATALOG_LISTINGS } from './catalogListings.ts';
import {
  ListingReadError,
  requestBody,
  type CatalogSource
} from './listingPage.ts';

const PUBLISHED_SITEMAP_URL = toAbsoluteUrl('/sitemap.xml');
const COMPLETE_URLSET = /^<\?xml [^>]*\?>\s*<urlset[\s>][\s\S]*<\/urlset>\s*$/;

function missingTypes(xml: string): string[] {
  return Object.values(RECORD_TYPES)
    .map((type) => CATALOG_LISTINGS[type])
    .filter(
      (listing) => !xml.includes(`<loc>${toAbsoluteUrl(listing.addressOf(''))}`)
    )
    .map((listing) => listing.name);
}

export async function readPublishedSitemap(
  source: Pick<CatalogSource, 'fetch'>
): Promise<string> {
  const { status, body } = await requestBody(source, PUBLISHED_SITEMAP_URL, {
    redirect: 'manual'
  });
  if (status !== 200)
    throw new ListingReadError(`${PUBLISHED_SITEMAP_URL} answered ${status}`);
  if (!COMPLETE_URLSET.test(body))
    throw new ListingReadError('it is not a complete sitemap');
  const missing = missingTypes(body);
  if (missing.length > 0)
    throw new ListingReadError(`it has no ${missing.join(', ')}`);
  return body;
}
