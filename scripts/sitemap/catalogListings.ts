import {
  anomalyPath,
  familyPath,
  gardenInputPath,
  plantPath,
  RECORD_TYPES,
  type RecordType
} from '../../src/shared/seo/recordPaths.ts';

const PAGE_SIZE = 100;

export interface CatalogListing {
  readonly name: string;
  readonly requestUrl: (apiUrl: string, page: number) => string;
  readonly addressOf: (key: string) => string;
  readonly requiresSlug: boolean;
}

function listingUrl(
  path: string,
  selection: Readonly<Record<string, string>> = {}
): CatalogListing['requestUrl'] {
  return (apiUrl, page) => {
    const query = new URLSearchParams({
      'pagination[page]': `${page}`,
      'pagination[limit]': `${PAGE_SIZE}`,
      ...selection
    });
    return `${apiUrl}${path}?${query}`;
  };
}

function slugListingUrl(path: string, resource: string) {
  return listingUrl(path, {
    'sort[slug]': 'asc',
    [`fields[${resource}]`]: 'slug'
  });
}

export const CATALOG_LISTINGS: Readonly<Record<RecordType, CatalogListing>> = {
  [RECORD_TYPES.plant]: {
    name: 'plants',
    requestUrl: listingUrl('/api/v1/plants'),
    addressOf: (key) => plantPath({ id: key }),
    requiresSlug: false
  },
  [RECORD_TYPES.family]: {
    name: 'families',
    requestUrl: slugListingUrl('/api/v1/families', 'families'),
    addressOf: familyPath,
    requiresSlug: true
  },
  [RECORD_TYPES.anomaly]: {
    name: 'anomalies',
    requestUrl: slugListingUrl('/api/v1/anomalies', 'anomalies'),
    addressOf: anomalyPath,
    requiresSlug: true
  },
  [RECORD_TYPES.gardenInput]: {
    name: 'garden inputs',
    requestUrl: slugListingUrl('/api/v1/garden-inputs', 'gardenInputs'),
    addressOf: gardenInputPath,
    requiresSlug: true
  }
};
