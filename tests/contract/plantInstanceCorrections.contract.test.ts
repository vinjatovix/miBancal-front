import { afterEach, describe, expect, it, vi } from 'vitest';

import { batchUpdateCrops } from '../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { buildPlantInstance } from '../fixtures/plantInstances/buildPlantInstance';
import {
  lastRequest,
  requestBodyOf,
  stubFetchOk
} from '../test-utils/stubFetch';
import { validateRequest, validateSchema } from './openApiContract';

const CROP_ID = '00000000-0000-4000-8000-000000000001';
const CORRECTED_DAY = '2026-12-04';

describe('contract: corrected sowing day of a saved crop', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends only the corrected day and its version', async () => {
    const fetchMock = stubFetchOk([]);

    await batchUpdateCrops([
      { id: CROP_ID, version: 3, sownAt: CORRECTED_DAY }
    ]);

    const request = lastRequest(fetchMock);
    const body = requestBodyOf(fetchMock, 'PATCH');
    expect(request.url).toMatch(/\/api\/v1\/plant-instances\/batch$/);
    expect(validateRequest('patch', request.url)).toEqual([]);
    expect(body).toEqual({
      items: [{ id: CROP_ID, version: 3, sownAt: CORRECTED_DAY }]
    });
    expect(validateSchema('BatchUpdatePlantInstancesRequest', body)).toEqual(
      []
    );
  });

  it('accepts a crop that has sprouted', () => {
    const instance = JSON.parse(
      JSON.stringify(buildPlantInstance({ germinatedAt: CORRECTED_DAY }))
    );

    expect(validateSchema('PlantInstanceResponse', instance)).toEqual([]);
    expect(
      validateSchema('PlantInstanceResponse', {
        ...instance,
        germinatedAt: 'yesterday'
      })
    ).not.toEqual([]);
  });
});
