import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  batchCreateCrops,
  batchUpdateCrops
} from '../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { buildPlantInstance } from '../fixtures/plantInstances/buildPlantInstance';
import {
  SEED_LOT_ID,
  SEED_LOT_PLANT_ID
} from '../fixtures/seedLots/buildSeedLot';
import {
  lastRequest,
  requestBodyOf,
  stubFetchOk
} from '../test-utils/stubFetch';
import { validateRequest, validateSchema } from './openApiContract';

const CROP_ID = '00000000-0000-4000-8000-000000000001';
const BED_ID = '00000000-0000-4000-8000-000000000002';
const CORRECTED_DAY = '2026-12-04';
const NURSERY = 'Vivero del barrio';

describe('contract: corrected data of a saved crop', () => {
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

  it.each([
    [{ variety: 'Raf', notes: 'Junto al muro', seedLotId: SEED_LOT_ID }],
    [{ variety: null, notes: null, seedLotId: null }]
  ])('sends only the variety, the notes and the lot: %o', async (changes) => {
    const fetchMock = stubFetchOk([]);

    await batchUpdateCrops([{ id: CROP_ID, version: 3, ...changes }]);

    const body = requestBodyOf(fetchMock, 'PATCH');
    expect(body).toEqual({ items: [{ id: CROP_ID, version: 3, ...changes }] });
    expect(validateSchema('BatchUpdatePlantInstancesRequest', body)).toEqual(
      []
    );
  });

  it('sends the variety and the notes of a new crop', async () => {
    const fetchMock = stubFetchOk([]);

    await batchCreateCrops(BED_ID, [
      {
        id: CROP_ID,
        plantId: SEED_LOT_PLANT_ID,
        position: { x: 10, y: 20 },
        growthStatus: 'planted',
        sownAt: CORRECTED_DAY,
        variety: 'Raf',
        notes: 'Junto al muro'
      }
    ]);

    const request = lastRequest(fetchMock);
    const body = requestBodyOf(fetchMock, 'POST');
    expect(validateRequest('post', request.url)).toEqual([]);
    expect(body).toMatchObject({
      items: [{ variety: 'Raf', notes: 'Junto al muro' }]
    });
    expect(validateSchema('BatchPlacePlantInstancesRequest', body)).toEqual([]);
  });

  it.each([
    [{ boughtSeedling: { plantedAt: CORRECTED_DAY }, seedLotId: null }],
    [{ boughtSeedling: { plantedAt: CORRECTED_DAY } }],
    [{ boughtSeedling: { sownAtEstimated: false } }],
    [{ boughtSeedling: { nursery: NURSERY } }],
    [{ boughtSeedling: { nursery: null } }],
    [{ boughtSeedling: null }]
  ])('sends the data of a bought seedling: %o', async (changes) => {
    const fetchMock = stubFetchOk([]);

    await batchUpdateCrops([{ id: CROP_ID, version: 3, ...changes }]);

    const body = requestBodyOf(fetchMock, 'PATCH');
    expect(body).toEqual({ items: [{ id: CROP_ID, version: 3, ...changes }] });
    expect(validateSchema('BatchUpdatePlantInstancesRequest', body)).toEqual(
      []
    );
  });

  it('sends a new crop as a bought seedling', async () => {
    const boughtSeedling = {
      plantedAt: CORRECTED_DAY,
      sownAtEstimated: true,
      nursery: NURSERY
    } as const;
    const fetchMock = stubFetchOk([]);

    await batchCreateCrops(BED_ID, [
      {
        id: CROP_ID,
        plantId: SEED_LOT_PLANT_ID,
        position: { x: 10, y: 20 },
        growthStatus: 'planted',
        sownAt: CORRECTED_DAY,
        boughtSeedling
      }
    ]);

    const body = requestBodyOf(fetchMock, 'POST');
    expect(body).toMatchObject({ items: [{ boughtSeedling }] });
    expect(validateSchema('BatchPlacePlantInstancesRequest', body)).toEqual([]);
    expect(
      validateSchema('BatchPlacePlantInstancesRequest', {
        bedId: BED_ID,
        items: [
          {
            id: CROP_ID,
            plantId: SEED_LOT_PLANT_ID,
            sownAt: CORRECTED_DAY,
            boughtSeedling: { sownAtEstimated: true }
          }
        ]
      })
    ).not.toEqual([]);
  });

  it('refuses a nursery with more than 100 characters', () => {
    const correctionWith = (nursery: string) => ({
      items: [{ id: CROP_ID, version: 3, boughtSeedling: { nursery } }]
    });

    expect(
      validateSchema(
        'BatchUpdatePlantInstancesRequest',
        correctionWith('x'.repeat(100))
      )
    ).toEqual([]);
    expect(
      validateSchema(
        'BatchUpdatePlantInstancesRequest',
        correctionWith('x'.repeat(101))
      )
    ).not.toEqual([]);
  });

  it('accepts a crop that came from a nursery', () => {
    const instance = JSON.parse(
      JSON.stringify(
        buildPlantInstance({
          boughtSeedling: { plantedAt: CORRECTED_DAY, nursery: NURSERY }
        })
      )
    );

    expect(validateSchema('PlantInstanceResponse', instance)).toEqual([]);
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
