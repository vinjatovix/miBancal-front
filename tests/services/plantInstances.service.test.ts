import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances,
  createPlantInstance,
  deletePlantInstance,
  getAllPlantInstancesByBeds,
  transplantPlantInstances,
  updatePlantInstance
} from '../../src/services/plantInstances.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../src/shared/errors/PreconditionFailedError';
import { buildPlantInstance } from '../fixtures/plantInstances/buildPlantInstance';
import {
  buildTransplantRequestBody,
  buildTransplantResponse
} from '../fixtures/plantInstances/buildTransplantResponse';
import {
  API_URL,
  errorResponse,
  JSON_HEADERS,
  lastRequest,
  okResponse,
  requestUrls,
  stubFetchByRequest,
  stubFetchError,
  stubFetchHeld,
  stubFetchOk,
  stubFetchSequence
} from '../test-utils/stubFetch';

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';
const INSTANCE_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const ETAG = 'W/"abc123"';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('createPlantInstance', () => {
  it('posts to the plant instances collection and returns the created resource with etag', async () => {
    const instance = buildPlantInstance();
    const fetchMock = stubFetchOk(instance, { ETag: ETAG });

    const result = await createPlantInstance({
      id: INSTANCE_ID,
      bedId: BED_ID,
      plantId: instance.plantId,
      position: { x: 60, y: 40 },
      sownAt: '2026-11-07'
    });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${API_URL}/api/v1/plant-instances`);
    expect(init?.method).toBe('POST');
    expect(result.data).toEqual(instance);
    expect(result.etag).toBe('"abc123"');
  });

  it('throws ApiError on a failed creation', async () => {
    stubFetchError(400, { message: 'Invalid' });

    await expect(
      createPlantInstance({
        id: INSTANCE_ID,
        bedId: BED_ID,
        plantId: BED_ID,
        sownAt: '2026-11-07'
      })
    ).rejects.toThrow(ApiError);
  });
});

describe('updatePlantInstance', () => {
  it('patches an instance sending the If-Match header', async () => {
    const instance = buildPlantInstance({ position: { x: 80, y: 55 } });
    const fetchMock = stubFetchOk(instance, { ETag: 'W/"next"' });

    const result = await updatePlantInstance(
      INSTANCE_ID,
      { position: { x: 80, y: 55 } },
      '"abc123"'
    );

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${API_URL}/api/v1/plant-instances/${INSTANCE_ID}`);
    expect(init?.method).toBe('PATCH');
    expect(init?.headers).toMatchObject({ 'If-Match': '"abc123"' });
    expect(result.data).toEqual(instance);
    expect(result.etag).toBe('"next"');
  });

  it('throws PreconditionFailedError on a 412 concurrency conflict', async () => {
    stubFetchError(412, { message: 'Conflict' });

    await expect(
      updatePlantInstance(INSTANCE_ID, { position: { x: 1, y: 2 } }, '"stale"')
    ).rejects.toThrow(PreconditionFailedError);
  });
});

describe('deletePlantInstance', () => {
  it('deletes an instance sending the reason and the If-Match header and resolves on 204', async () => {
    const fetchMock = stubFetchSequence({
      ok: true,
      status: 204,
      body: undefined
    });

    await expect(
      deletePlantInstance(INSTANCE_ID, '"abc123"', 'mistake')
    ).resolves.toBeUndefined();

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/plant-instances/${INSTANCE_ID}?reason=mistake`
    );
    expect(init?.method).toBe('DELETE');
    expect(init?.headers).toMatchObject({ 'If-Match': '"abc123"' });
  });
});

describe('batchPlacePlantInstances', () => {
  it('posts batch items to the batch endpoint and returns created instances with etag', async () => {
    const instance = buildPlantInstance();
    const fetchMock = stubFetchOk([instance], { ETag: ETAG });

    const result = await batchPlacePlantInstances({
      bedId: BED_ID,
      items: [
        {
          id: INSTANCE_ID,
          plantId: instance.plantId,
          position: { x: 60, y: 40 },
          growthStatus: 'planted',
          sownAt: '2026-11-07'
        }
      ]
    });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${API_URL}/api/v1/plant-instances/batch`);
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(
      JSON.stringify({
        bedId: BED_ID,
        items: [
          {
            id: INSTANCE_ID,
            plantId: instance.plantId,
            position: { x: 60, y: 40 },
            growthStatus: 'planted',
            sownAt: '2026-11-07'
          }
        ]
      })
    );
    expect(result.data).toEqual([instance]);
    expect(result.etag).toBe('"abc123"');
  });

  it('throws ApiError on batch placement failure', async () => {
    stubFetchError(400, { message: 'Invalid batch items' });

    await expect(
      batchPlacePlantInstances({
        bedId: BED_ID,
        items: [{ id: INSTANCE_ID, plantId: BED_ID, sownAt: '2026-11-07' }]
      })
    ).rejects.toThrow(ApiError);
  });
});

describe('batchUpdatePlantInstances', () => {
  it('patches batch items to the batch endpoint and returns updated instances with etag', async () => {
    const instance = buildPlantInstance({
      position: { x: 80, y: 55 },
      version: 2
    });
    const fetchMock = stubFetchOk([instance], { ETag: 'W/"next"' });

    const result = await batchUpdatePlantInstances({
      items: [
        {
          id: INSTANCE_ID,
          version: 1,
          position: { x: 80, y: 55 }
        }
      ]
    });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${API_URL}/api/v1/plant-instances/batch`);
    expect(init?.method).toBe('PATCH');
    expect(init?.body).toBe(
      JSON.stringify({
        items: [
          {
            id: INSTANCE_ID,
            version: 1,
            position: { x: 80, y: 55 }
          }
        ]
      })
    );
    expect(result.data).toEqual([instance]);
    expect(result.etag).toBe('"next"');
  });

  it('throws PreconditionFailedError on 412 batch update version conflict', async () => {
    stubFetchError(412, { message: 'OCC Conflict' });

    await expect(
      batchUpdatePlantInstances({
        items: [{ id: INSTANCE_ID, version: 1, position: { x: 10, y: 10 } }]
      })
    ).rejects.toThrow(PreconditionFailedError);
  });
});

describe('batchRemovePlantInstances', () => {
  it('deletes batch items with version and resolves on 204', async () => {
    const fetchMock = stubFetchSequence({
      ok: true,
      status: 204,
      body: undefined
    });

    await expect(
      batchRemovePlantInstances({
        items: [{ id: INSTANCE_ID, version: 1, reason: 'mistake' }]
      })
    ).resolves.toBeUndefined();

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${API_URL}/api/v1/plant-instances/batch`);
    expect(init?.method).toBe('DELETE');
    expect(init?.body).toBe(
      JSON.stringify({
        items: [{ id: INSTANCE_ID, version: 1, reason: 'mistake' }]
      })
    );
  });

  it('throws PreconditionFailedError on 412 batch remove version conflict', async () => {
    stubFetchError(412, { message: 'OCC Conflict' });

    await expect(
      batchRemovePlantInstances({
        items: [{ id: INSTANCE_ID, version: 1, reason: 'mistake' }]
      })
    ).rejects.toThrow(PreconditionFailedError);
  });
});

describe('getAllPlantInstancesByBeds', () => {
  const BED_B1 = 'b1000000-0000-4000-8000-000000000001';
  const BED_B2 = 'b2000000-0000-4000-8000-000000000002';

  function bedsUrl(bedIds: readonly string[], page = 1): string {
    return `${API_URL}/api/v1/plant-instances?filter[bedId][in]=${bedIds.join(',')}&pagination[page]=${page}&pagination[limit]=100&sort[sownAt]=asc`;
  }

  function instancesPage(
    ids: readonly string[],
    page: number,
    totalPages: number
  ) {
    return okResponse({
      data: ids.map((id) => buildPlantInstance({ id })),
      pagination: { page, limit: 100, totalPages, totalItems: ids.length }
    });
  }

  function bedIdsFrom(count: number): string[] {
    return Array.from(
      { length: count },
      (_, index) => `bed-${String(index).padStart(3, '0')}`
    );
  }

  function pageOf(url: string): number {
    return Number(/pagination\[page]=(\d+)/.exec(url)?.[1]);
  }

  it('reads the crops of every bed in one request', async () => {
    const fetchMock = stubFetchSequence(instancesPage(['a', 'b'], 1, 1));

    const result = await getAllPlantInstancesByBeds([BED_B2, BED_B1]);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(bedsUrl([BED_B1, BED_B2]));
    expect(init).toEqual({ headers: JSON_HEADERS });
    expect(result).toEqual({
      data: [buildPlantInstance({ id: 'a' }), buildPlantInstance({ id: 'b' })]
    });
  });

  it('builds the same url for repeated and unordered bed ids', async () => {
    const fetchMock = stubFetchByRequest(() => instancesPage([], 1, 1));

    await getAllPlantInstancesByBeds([BED_B2, BED_B1, BED_B2]);
    await getAllPlantInstancesByBeds([BED_B1, BED_B2]);

    expect(requestUrls(fetchMock)).toEqual([
      bedsUrl([BED_B1, BED_B2]),
      bedsUrl([BED_B1, BED_B2])
    ]);
  });

  it('splits 150 beds into two parallel requests of 100 and 50', async () => {
    const bedIds = bedIdsFrom(150);
    const held = stubFetchHeld(() => instancesPage([], 1, 1));

    const reading = getAllPlantInstancesByBeds([...bedIds].reverse());
    await vi.waitFor(() => expect(held.fetchMock).toHaveBeenCalledTimes(2));
    held.releaseAll();
    await reading;

    expect(requestUrls(held.fetchMock)).toEqual([
      bedsUrl(bedIds.slice(0, 100)),
      bedsUrl(bedIds.slice(100))
    ]);
  });

  it('requests pages 2 and 3 before either resolves', async () => {
    const held = stubFetchHeld((url) =>
      instancesPage([`crop-${pageOf(url)}`], pageOf(url), 3)
    );

    const reading = getAllPlantInstancesByBeds([BED_B1]);
    await vi.waitFor(() => expect(held.fetchMock).toHaveBeenCalledTimes(1));
    held.releaseAll();
    await vi.waitFor(() => expect(held.fetchMock).toHaveBeenCalledTimes(3));
    held.releaseAll();

    const result = await reading;
    expect(requestUrls(held.fetchMock)).toEqual([
      bedsUrl([BED_B1], 1),
      bedsUrl([BED_B1], 2),
      bedsUrl([BED_B1], 3)
    ]);
    expect(result.data.map((instance) => instance.id)).toEqual([
      'crop-1',
      'crop-2',
      'crop-3'
    ]);
  });

  it('rejects when one page fails', async () => {
    stubFetchByRequest((url) =>
      pageOf(url) === 2
        ? errorResponse(500, { message: 'Server error' })
        : instancesPage(['a'], pageOf(url), 3)
    );

    await expect(getAllPlantInstancesByBeds([BED_B1])).rejects.toThrow(
      ApiError
    );
  });

  it('rejects when the second group fails and the first succeeds', async () => {
    const bedIds = bedIdsFrom(150);
    stubFetchByRequest((url) =>
      url.includes('bed-100')
        ? errorResponse(500, { message: 'Server error' })
        : instancesPage(['a'], 1, 1)
    );

    await expect(getAllPlantInstancesByBeds(bedIds)).rejects.toThrow(ApiError);
  });

  it('joins groups and pages without repeated crops', async () => {
    stubFetchByRequest((url) => {
      if (url.includes('bed-100')) return instancesPage(['c', 'a'], 1, 1);
      return pageOf(url) === 1
        ? instancesPage(['a', 'b'], 1, 2)
        : instancesPage(['b'], 2, 2);
    });

    const result = await getAllPlantInstancesByBeds(bedIdsFrom(150));

    expect(result.data.map((instance) => instance.id)).toEqual(['a', 'b', 'c']);
  });

  it('returns no crops without calling fetch for an empty list', async () => {
    const fetchMock = stubFetchOk({});

    await expect(getAllPlantInstancesByBeds([])).resolves.toEqual({
      data: []
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('transplantPlantInstances', () => {
  it('posts the request to the transplant endpoint', async () => {
    const fetchMock = stubFetchOk([buildTransplantResponse()]);
    const request = buildTransplantRequestBody();

    await transplantPlantInstances(request);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${API_URL}/api/v1/plant-instances/transplant`);
    expect(init?.method).toBe('POST');
  });

  it('sends the request body unchanged', async () => {
    const fetchMock = stubFetchOk([buildTransplantResponse()]);
    const request = buildTransplantRequestBody();

    await transplantPlantInstances(request);

    expect(lastRequest(fetchMock).init?.body).toBe(JSON.stringify(request));
  });

  it('sends no If-Match header', async () => {
    const fetchMock = stubFetchOk([buildTransplantResponse()]);

    await transplantPlantInstances(buildTransplantRequestBody());

    expect(lastRequest(fetchMock).init?.headers).not.toHaveProperty('If-Match');
  });

  it('throws ApiError with the conflict details on a 409', async () => {
    stubFetchError(409, {
      message: 'Spatial conflict',
      errors: { conflictType: 'bounds', itemIndex: '0' }
    });

    const error = await transplantPlantInstances(
      buildTransplantRequestBody()
    ).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      errors: { conflictType: 'bounds', itemIndex: '0' }
    });
  });

  it('throws PreconditionFailedError on a 412 with a stale version', async () => {
    stubFetchError(412, { message: 'Version mismatch' });

    await expect(
      transplantPlantInstances(buildTransplantRequestBody())
    ).rejects.toThrow(PreconditionFailedError);
  });

  it('returns the transplanted crops', async () => {
    const response = [buildTransplantResponse()];
    stubFetchOk(response);

    const result = await transplantPlantInstances(buildTransplantRequestBody());

    expect(JSON.parse(JSON.stringify(result))).toEqual(
      JSON.parse(JSON.stringify(response))
    );
  });
});
