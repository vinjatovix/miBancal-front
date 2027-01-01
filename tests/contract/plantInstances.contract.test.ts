import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  batchCreateCrops,
  batchRemoveCrops,
  batchUpdateCrops
} from '../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { MISTAKE_REMOVAL } from '../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import { getCropHistory } from '../../src/services/cropHistory.service';
import { getAllPlantInstancesByBeds } from '../../src/services/plantInstances.service';
import { CROP_END_REASONS } from '../../src/types/PlantInstance/PlantInstance';
import type { ConfirmedCropRemoval } from '../../src/types/PlantInstance/plantPlacementTypes';
import {
  buildBatchPlacePlantInstancesRequest,
  buildCropPlacementItem,
  buildBatchRemovePlantInstancesRequest,
  buildBatchUpdatePlantInstancesRequest,
  buildPlacePlantInstance,
  buildPlantInstance,
  buildUpdatePlantInstance
} from '../fixtures/plantInstances/buildPlantInstance';
import {
  buildCropHistoryEntry,
  buildCropHistoryPage
} from '../fixtures/plantInstances/buildCropHistoryEntry';
import {
  lastRequest,
  requestBodyOf,
  stubFetchOk
} from '../test-utils/stubFetch';
import {
  assertContractRequest,
  validateRequest,
  validateSchema
} from './openApiContract';

describe('PlantInstanceResponse schema validation', () => {
  it('validates a complete PlantInstanceResponse fixture against OpenAPI schema', () => {
    const rawFixture = buildPlantInstance();
    const payload = JSON.parse(JSON.stringify(rawFixture));

    const violations = validateSchema('PlantInstanceResponse', payload);

    expect(violations).toEqual([]);
  });

  it.each(['harvested', 'dead'] as const)(
    'validates a PlantInstanceResponse with growth status %s',
    (growthStatus) => {
      const payload = JSON.parse(
        JSON.stringify(buildPlantInstance({ growthStatus }))
      );

      expect(validateSchema('PlantInstanceResponse', payload)).toEqual([]);
    }
  );

  it('validates PlantInstanceResponse without position', () => {
    const rawFixture = buildPlantInstance();
    const payload = JSON.parse(JSON.stringify(rawFixture));
    delete payload.position;

    const violations = validateSchema('PlantInstanceResponse', payload);

    expect(violations).toEqual([]);
  });

  it('rejects PlantInstanceResponse with negative coordinates', () => {
    const rawFixture = buildPlantInstance({ position: { x: -5, y: 10 } });
    const payload = JSON.parse(JSON.stringify(rawFixture));

    const violations = validateSchema('PlantInstanceResponse', payload);

    expect(violations).not.toEqual([]);
  });

  it('rejects PlantInstanceResponse when missing required bedId', () => {
    const rawFixture = buildPlantInstance();
    const payload = JSON.parse(JSON.stringify(rawFixture));
    delete payload.bedId;

    const violations = validateSchema('PlantInstanceResponse', payload);

    expect(violations).not.toEqual([]);
  });

  it('rejects PlantInstanceResponse with invalid UUID format in id', () => {
    const rawFixture = buildPlantInstance({ id: 'invalid-uuid' });
    const payload = JSON.parse(JSON.stringify(rawFixture));

    const violations = validateSchema('PlantInstanceResponse', payload);

    expect(violations).not.toEqual([]);
  });
});

describe('crops confirmed as sown here', () => {
  const CROP_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

  it('accepts a response of a confirmed crop', () => {
    const payload = JSON.parse(
      JSON.stringify(buildPlantInstance({ sownHere: true }))
    );

    expect(validateSchema('PlantInstanceResponse', payload)).toEqual([]);
  });

  it('accepts a confirmed creation', () => {
    const [item] = buildBatchPlacePlantInstancesRequest().items;
    const payload = buildBatchPlacePlantInstancesRequest({
      items: [{ ...item, sownHere: true }]
    });

    expect(validateSchema('BatchPlacePlantInstancesRequest', payload)).toEqual(
      []
    );
  });

  it.each([
    [
      'a seedling into a confirmed seed',
      { sownHere: true, boughtSeedling: null }
    ],
    ['a confirmed seed into an unconfirmed one', { sownHere: false }]
  ])('accepts a correction that turns %s', (_, change) => {
    const payload = buildBatchUpdatePlantInstancesRequest({
      items: [{ id: CROP_ID, version: 1, ...change }]
    });

    expect(validateSchema('BatchUpdatePlantInstancesRequest', payload)).toEqual(
      []
    );
  });
});

describe('PlacePlantInstance schema validation', () => {
  it('validates a complete PlacePlantInstance fixture', () => {
    const payload = buildPlacePlantInstance();

    const violations = validateSchema('PlacePlantInstance', payload);

    expect(violations).toEqual([]);
  });

  it('validates PlacePlantInstance without optional position', () => {
    const payload = buildPlacePlantInstance();
    delete (payload as { position?: unknown }).position;

    const violations = validateSchema('PlacePlantInstance', payload);

    expect(violations).toEqual([]);
  });

  it('rejects PlacePlantInstance without required plantId', () => {
    const payload = buildPlacePlantInstance();
    delete (payload as { plantId?: unknown }).plantId;

    const violations = validateSchema('PlacePlantInstance', payload);

    expect(violations).not.toEqual([]);
  });
});

describe('UpdatePlantInstance schema validation', () => {
  it('validates an UpdatePlantInstance fixture', () => {
    const payload = buildUpdatePlantInstance();

    const violations = validateSchema('UpdatePlantInstance', payload);

    expect(violations).toEqual([]);
  });

  it('validates UpdatePlantInstance with null variety and notes', () => {
    const payload = buildUpdatePlantInstance({
      variety: null,
      notes: null
    });

    const violations = validateSchema('UpdatePlantInstance', payload);

    expect(violations).toEqual([]);
  });

  it('rejects UpdatePlantInstance with negative position', () => {
    const payload = buildUpdatePlantInstance({
      position: { x: 10, y: -20 }
    });

    const violations = validateSchema('UpdatePlantInstance', payload);

    expect(violations).not.toEqual([]);
  });
});

describe('PaginatedPlantInstances schema validation', () => {
  it('validates PaginatedPlantInstances containing multiple items', () => {
    const instance = JSON.parse(JSON.stringify(buildPlantInstance()));
    const payload = {
      data: [instance],
      pagination: {
        page: 1,
        limit: 20,
        totalPages: 1,
        totalItems: 1
      }
    };

    const violations = validateSchema('PaginatedPlantInstances', payload);

    expect(violations).toEqual([]);
  });
});

describe('BatchPlacePlantInstancesRequest schema validation', () => {
  it('validates a complete BatchPlacePlantInstancesRequest fixture', () => {
    const payload = buildBatchPlacePlantInstancesRequest();

    const violations = validateSchema(
      'BatchPlacePlantInstancesRequest',
      payload
    );

    expect(violations).toEqual([]);
  });

  it('rejects BatchPlacePlantInstancesRequest when missing required bedId', () => {
    const payload = buildBatchPlacePlantInstancesRequest();
    delete (payload as { bedId?: unknown }).bedId;

    const violations = validateSchema(
      'BatchPlacePlantInstancesRequest',
      payload
    );

    expect(violations).not.toEqual([]);
  });

  it('rejects BatchPlacePlantInstancesRequest with empty items array', () => {
    const payload = buildBatchPlacePlantInstancesRequest({ items: [] });

    const violations = validateSchema(
      'BatchPlacePlantInstancesRequest',
      payload
    );

    expect(violations).not.toEqual([]);
  });

  it('rejects BatchPlacePlantInstancesRequest when an item has invalid UUID', () => {
    const payload = buildBatchPlacePlantInstancesRequest({
      items: [
        {
          id: 'invalid-id',
          plantId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
          position: { x: 10, y: 10 },
          sownAt: '2026-11-07'
        }
      ]
    });

    const violations = validateSchema(
      'BatchPlacePlantInstancesRequest',
      payload
    );

    expect(violations).not.toEqual([]);
  });
});

describe('BatchUpdatePlantInstancesRequest schema validation', () => {
  it('validates a complete BatchUpdatePlantInstancesRequest fixture', () => {
    const payload = buildBatchUpdatePlantInstancesRequest();

    const violations = validateSchema(
      'BatchUpdatePlantInstancesRequest',
      payload
    );

    expect(violations).toEqual([]);
  });

  it('rejects BatchUpdatePlantInstancesRequest when item is missing version', () => {
    const payload = {
      items: [
        {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          position: { x: 10, y: 10 }
        }
      ]
    };

    const violations = validateSchema(
      'BatchUpdatePlantInstancesRequest',
      payload
    );

    expect(violations).not.toEqual([]);
  });

  it('rejects BatchUpdatePlantInstancesRequest with negative version', () => {
    const payload = buildBatchUpdatePlantInstancesRequest({
      items: [
        {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          version: -1,
          position: { x: 10, y: 10 }
        }
      ]
    });

    const violations = validateSchema(
      'BatchUpdatePlantInstancesRequest',
      payload
    );

    expect(violations).not.toEqual([]);
  });

  it('rejects BatchUpdatePlantInstancesRequest with empty items array', () => {
    const payload = buildBatchUpdatePlantInstancesRequest({ items: [] });

    const violations = validateSchema(
      'BatchUpdatePlantInstancesRequest',
      payload
    );

    expect(violations).not.toEqual([]);
  });
});

describe('BatchRemovePlantInstancesRequest schema validation', () => {
  it('validates a complete BatchRemovePlantInstancesRequest fixture', () => {
    const payload = buildBatchRemovePlantInstancesRequest();

    const violations = validateSchema(
      'BatchRemovePlantInstancesRequest',
      payload
    );

    expect(violations).toEqual([]);
  });

  it('rejects BatchRemovePlantInstancesRequest when item is missing version', () => {
    const payload = {
      items: [
        {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa6'
        }
      ]
    };

    const violations = validateSchema(
      'BatchRemovePlantInstancesRequest',
      payload
    );

    expect(violations).not.toEqual([]);
  });

  it('rejects BatchRemovePlantInstancesRequest with empty items array', () => {
    const payload = buildBatchRemovePlantInstancesRequest({ items: [] });

    const violations = validateSchema(
      'BatchRemovePlantInstancesRequest',
      payload
    );

    expect(violations).not.toEqual([]);
  });
});

describe('planting draft batch removals with a reason', () => {
  const HARVESTED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
  const DEAD_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa7';
  const MISTAKE_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa8';
  const SEED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa9';

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function removalItem(id: string, version: number) {
    return { id, crop: buildCropPlacementItem({ id, version }) };
  }

  it('sends retirements with end day and a mistake without it in one valid batch', async () => {
    const fetchMock = stubFetchOk(undefined);

    await batchRemoveCrops([
      {
        ...removalItem(HARVESTED_ID, 3),
        removal: { reason: 'harvested', endedAt: '2026-12-06' }
      },
      {
        ...removalItem(DEAD_ID, 1),
        removal: { reason: 'dead', endedAt: '2026-12-04' }
      },
      { ...removalItem(MISTAKE_ID, 7), removal: MISTAKE_REMOVAL }
    ]);

    const { url } = lastRequest(fetchMock);
    const body = requestBodyOf(fetchMock, 'DELETE');
    expect(validateRequest('delete', url)).toEqual([]);
    expect(body).toEqual({
      items: [
        {
          id: HARVESTED_ID,
          version: 3,
          reason: 'harvested',
          endedAt: '2026-12-06'
        },
        { id: DEAD_ID, version: 1, reason: 'dead', endedAt: '2026-12-04' },
        { id: MISTAKE_ID, version: 7, reason: 'mistake' }
      ]
    });
    expect(validateSchema('BatchRemovePlantInstancesRequest', body)).toEqual(
      []
    );
  });

  it.each<[string, ConfirmedCropRemoval]>([
    [
      'thinned with its day',
      { reason: CROP_END_REASONS.thinned, endedAt: '2026-12-05' }
    ],
    ['not germinated without a day', { reason: CROP_END_REASONS.notGerminated }]
  ])('sends a seed removed as %s in a valid batch', async (_label, removal) => {
    const fetchMock = stubFetchOk(undefined);

    await batchRemoveCrops([{ ...removalItem(SEED_ID, 4), removal }]);

    const body = requestBodyOf(fetchMock, 'DELETE');
    expect(body).toEqual({
      items: [{ id: SEED_ID, version: 4, ...removal }]
    });
    expect(validateSchema('BatchRemovePlantInstancesRequest', body)).toEqual(
      []
    );
  });

  it('rejects an end day that is not a calendar date', () => {
    const body = {
      items: [
        {
          id: HARVESTED_ID,
          version: 3,
          reason: 'harvested',
          endedAt: '2026-12-06T10:00:00Z'
        }
      ]
    };

    expect(
      validateSchema('BatchRemovePlantInstancesRequest', body)
    ).not.toEqual([]);
  });

  it('rejects an item without reason', () => {
    const body = { items: [{ id: MISTAKE_ID, version: 7 }] };

    expect(
      validateSchema('BatchRemovePlantInstancesRequest', body)
    ).not.toEqual([]);
  });
});

describe('plant instances read by beds', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends a request declared in the contract', async () => {
    const fetchMock = stubFetchOk({
      data: [buildPlantInstance()],
      pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 1 }
    });

    await getAllPlantInstancesByBeds([
      'd3b07384-d113-48e0-bb12-f0183f05b0c8',
      '6f1c1f8e-5d0a-4b3e-9a51-0d2f0b8f6c11'
    ]);

    const { url } = lastRequest(fetchMock);
    expect(validateRequest('get', url)).toEqual([]);
    await expect(
      assertContractRequest({ url, method: 'GET', strictParameters: true })
    ).resolves.toBeUndefined();
  });
});

describe('planting draft batch payloads with growth status', () => {
  const CROP_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
  const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';
  const PLANT_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['status only', { growthStatus: 'harvested' as const }],
    [
      'status and position',
      { position: { x: 20, y: 15 }, growthStatus: 'dead' as const }
    ],
    ['position only', { position: { x: 80, y: 30 } }]
  ])(
    'sends a %s update that validates against BatchUpdatePlantInstancesRequest',
    async (_label, change) => {
      const fetchMock = stubFetchOk([]);

      await batchUpdateCrops([{ id: CROP_ID, version: 3, ...change }]);

      expect(
        validateSchema(
          'BatchUpdatePlantInstancesRequest',
          requestBodyOf(fetchMock, 'PATCH')
        )
      ).toEqual([]);
    }
  );

  it('sends a dead creation that validates against BatchPlacePlantInstancesRequest', async () => {
    const fetchMock = stubFetchOk({ data: [] });

    const crop = { id: CROP_ID, plantId: PLANT_ID, sownAt: '2026-12-04' };
    await batchCreateCrops(BED_ID, [
      { ...crop, position: { x: 10, y: 10 }, growthStatus: 'dead' }
    ]);

    const body = requestBodyOf(fetchMock, 'POST');
    expect(body).toMatchObject({ items: [{ growthStatus: 'dead' }] });
    expect(validateSchema('BatchPlacePlantInstancesRequest', body)).toEqual([]);
  });
});

describe('crop history contract', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('accepts a page of ended stays', () => {
    const page = buildCropHistoryPage([buildCropHistoryEntry()]);

    expect(page.data).toHaveLength(1);
    expect(validateSchema('PaginatedCropHistory', page)).toEqual([]);
  });

  it.each(['kept', 'discarded'] as const)(
    'reads the %s crops with declared parameters only',
    async (kind) => {
      const fetchMock = stubFetchOk(buildCropHistoryPage([]));

      await getCropHistory(['d3b07384-d113-48e0-bb12-f0183f05b0c8'], kind);

      const { url } = lastRequest(fetchMock);
      expect(url).toContain('/api/v1/plant-instances/history?');
      expect(validateRequest('get', url)).toEqual([]);
      await expect(
        assertContractRequest({ url, method: 'GET', strictParameters: true })
      ).resolves.toBeUndefined();
    }
  );
});
