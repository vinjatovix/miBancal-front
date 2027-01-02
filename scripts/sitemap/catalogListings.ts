import {
  anomalyPath,
  familyPath,
  gardenInputPath,
  plantPath,
  RECORD_TYPES,
  type RecordType
} from '../../src/shared/seo/recordPaths.ts';
import {
  familyPreview,
  illustratedPreview,
  plantPreview,
  type PreviewOf
} from '../linkPreviews/recordPreview.ts';

const PAGE_SIZE = 100;

export interface CatalogListing {
  readonly name: string;
  readonly requestUrl: (apiUrl: string, page: number) => string;
  readonly addressOf: (key: string) => string;
  readonly previewOf: PreviewOf;
}

function listingUrl(
  path: string,
  selection: Readonly<Record<string, string>>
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

function slugListingUrl(path: string, resource: string, fields: string) {
  return listingUrl(path, {
    'sort[slug]': 'asc',
    [`fields[${resource}]`]: fields
  });
}

export const CATALOG_LISTINGS: Readonly<Record<RecordType, CatalogListing>> = {
  [RECORD_TYPES.plant]: {
    name: 'plants',
    requestUrl: listingUrl('/api/v1/plants', {
      'fields[plants]': 'slug,identity,phenology,image'
    }),
    addressOf: (key) => plantPath({ id: key }),
    previewOf: plantPreview
  },
  [RECORD_TYPES.family]: {
    name: 'families',
    requestUrl: slugListingUrl(
      '/api/v1/families',
      'families',
      'slug,name,shortDescription'
    ),
    addressOf: familyPath,
    previewOf: familyPreview
  },
  [RECORD_TYPES.anomaly]: {
    name: 'anomalies',
    requestUrl: slugListingUrl(
      '/api/v1/anomalies',
      'anomalies',
      'slug,name,description,resources'
    ),
    addressOf: anomalyPath,
    previewOf: illustratedPreview
  },
  [RECORD_TYPES.gardenInput]: {
    name: 'garden inputs',
    requestUrl: slugListingUrl(
      '/api/v1/garden-inputs',
      'gardenInputs',
      'slug,name,description,resources'
    ),
    addressOf: gardenInputPath,
    previewOf: illustratedPreview
  }
};
