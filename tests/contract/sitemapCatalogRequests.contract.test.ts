import { describe, expect, it } from 'vitest';

import { CATALOG_LISTINGS } from '../../scripts/sitemap/catalogListings';
import { RECORD_TYPES } from '../../src/shared/seo/recordPaths';
import { API_URL } from '../test-utils/stubFetch';
import { assertContractRequest } from './openApiContract';

const PAGINATION = 'pagination[page]=2&pagination[limit]=100';

describe('sitemap catalog requests conform to contract', () => {
  it.each([
    [
      RECORD_TYPES.plant,
      `/api/v1/plants?${PAGINATION}&fields[plants]=slug,identity,phenology,image`
    ],
    [
      RECORD_TYPES.family,
      `/api/v1/families?${PAGINATION}&sort[slug]=asc&fields[families]=slug,name,shortDescription`
    ],
    [
      RECORD_TYPES.anomaly,
      `/api/v1/anomalies?${PAGINATION}&sort[slug]=asc&fields[anomalies]=slug,name,description,resources`
    ],
    [
      RECORD_TYPES.gardenInput,
      `/api/v1/garden-inputs?${PAGINATION}&sort[slug]=asc&fields[gardenInputs]=slug,name,description,resources`
    ]
  ])('%s', async (type, expected) => {
    const url = decodeURIComponent(
      CATALOG_LISTINGS[type].requestUrl(API_URL, 2)
    );

    expect(url).toBe(`${API_URL}${expected}`);
    await expect(
      assertContractRequest({ url, method: 'GET', strictParameters: true })
    ).resolves.toBeUndefined();
  });
});
