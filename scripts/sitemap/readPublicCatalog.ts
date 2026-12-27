import {
  RECORD_TYPES,
  type RecordType
} from '../../src/shared/seo/recordPaths.ts';
import { CATALOG_LISTINGS, type CatalogListing } from './catalogListings.ts';
import {
  ListingReadError,
  readListingPage,
  type CatalogSource,
  type ListedRecord
} from './listingPage.ts';

const MAX_LISTING_READS = 3;
const CREATION_SEGMENT = 'new';

export const LISTING_OUTCOMES = {
  complete: 'complete',
  failed: 'failed',
  unservable: 'unservable'
} as const;

export type ListingResult =
  | {
      readonly outcome: typeof LISTING_OUTCOMES.complete;
      readonly type: RecordType;
      readonly paths: readonly string[];
    }
  | {
      readonly outcome: typeof LISTING_OUTCOMES.failed;
      readonly type: RecordType;
      readonly reason: string;
    }
  | {
      readonly outcome: typeof LISTING_OUTCOMES.unservable;
      readonly type: RecordType;
      readonly slugs: readonly string[];
    };

function isServable(key: string): boolean {
  return (
    key !== '.' &&
    !key.includes('/') &&
    !/\.[\s\S]/.test(key) &&
    key.toLowerCase() !== CREATION_SEGMENT
  );
}

async function readEveryPage(
  source: CatalogSource,
  listing: CatalogListing
): Promise<readonly ListedRecord[] | undefined> {
  const records = new Map<string, ListedRecord>();
  const readPage = (page: number) =>
    readListingPage(source, listing.requestUrl(source.apiUrl, page));
  const first = await readPage(1);
  let current = first;
  let page = 1;
  while (current.totalItems === first.totalItems) {
    for (const record of current.records) records.set(record.id, record);
    if (page >= current.totalPages) {
      return records.size === first.totalItems
        ? [...records.values()]
        : undefined;
    }
    page += 1;
    current = await readPage(page);
  }
  return undefined;
}

async function readListing(
  source: CatalogSource,
  listing: CatalogListing
): Promise<readonly ListedRecord[]> {
  for (let read = 1; read <= MAX_LISTING_READS; read += 1) {
    const records = await readEveryPage(source, listing);
    if (records?.length === 0)
      throw new ListingReadError('the listing has no records');
    if (records) return records;
  }
  throw new ListingReadError(
    `the number of records does not match after ${MAX_LISTING_READS} reads`
  );
}

function toListingResult(
  type: RecordType,
  listing: CatalogListing,
  records: readonly ListedRecord[]
): ListingResult {
  const slugs = records
    .map((record) => record.slug || record.id)
    .filter((key) => !isServable(key));
  if (slugs.length > 0) {
    return { outcome: LISTING_OUTCOMES.unservable, type, slugs };
  }
  const withoutSlug = records.filter((record) => !record.slug);
  if (listing.requiresSlug && withoutSlug.length > 0) {
    const ids = withoutSlug.map((record) => record.id).join(', ');
    throw new ListingReadError(`records without a slug: ${ids}`);
  }
  const paths = records.map((record) =>
    listing.addressOf(record.slug || record.id)
  );
  return {
    outcome: LISTING_OUTCOMES.complete,
    type,
    paths: [...new Set(paths)].sort((first, second) =>
      first.localeCompare(second, 'es')
    )
  };
}

async function readRecordType(
  source: CatalogSource,
  type: RecordType
): Promise<ListingResult> {
  const listing = CATALOG_LISTINGS[type];
  try {
    return toListingResult(type, listing, await readListing(source, listing));
  } catch (error) {
    if (!(error instanceof ListingReadError)) throw error;
    return { outcome: LISTING_OUTCOMES.failed, type, reason: error.message };
  }
}

export function readPublicCatalog(
  source: CatalogSource
): Promise<readonly ListingResult[]> {
  return Promise.all(
    Object.values(RECORD_TYPES).map((type) => readRecordType(source, type))
  );
}
