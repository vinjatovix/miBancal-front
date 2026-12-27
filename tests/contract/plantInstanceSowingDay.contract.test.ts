import { afterEach, describe, expect, it, vi } from 'vitest';

import { batchCreateCrops } from '../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import {
  lastRequest,
  requestBodyOf,
  stubFetchOk
} from '../test-utils/stubFetch';
import { validateRequest, validateSchema } from './openApiContract';

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';
const CROP_ID = '00000000-0000-4000-8000-000000000001';
const PLANT_ID = '00000000-0000-4000-8000-000000000002';
const FUTURE_DAY = '2099-01-04';

describe('contract: day of the crops sown on the plan', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('accepts a future sowing day in the batch that places crops', async () => {
    const fetchMock = stubFetchOk({ data: [] });

    await batchCreateCrops(BED_ID, [
      {
        id: CROP_ID,
        plantId: PLANT_ID,
        growthStatus: 'planted',
        position: { x: 10, y: 10 },
        sownAt: FUTURE_DAY
      }
    ]);

    const body = requestBodyOf(fetchMock, 'POST');
    expect(validateRequest('post', lastRequest(fetchMock).url)).toEqual([]);
    expect(body).toMatchObject({ items: [{ sownAt: FUTURE_DAY }] });
    expect(validateSchema('BatchPlacePlantInstancesRequest', body)).toEqual([]);
  });
});
