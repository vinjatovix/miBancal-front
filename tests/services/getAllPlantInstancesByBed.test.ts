import { afterEach, describe, expect, it, vi } from 'vitest';

import { getAllPlantInstancesByBed } from '../../src/services/plantInstances.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import { buildPlantInstance } from '../fixtures/plantInstances/buildPlantInstance';
import {
  API_URL,
  errorResponse,
  okResponse,
  stubFetchSequence,
  type FetchMock
} from '../test-utils/stubFetch';

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';

function pageUrl(page: number): string {
  return `${API_URL}/api/v1/plant-instances?filter[bedId][eq]=${BED_ID}&pagination[page]=${page}&pagination[limit]=100&sort[sownAt]=asc`;
}

function page(ids: readonly string[], pageNumber: number, totalPages: number) {
  return okResponse(
    {
      data: ids.map((id) => buildPlantInstance({ id })),
      pagination: {
        page: pageNumber,
        limit: 100,
        totalPages,
        totalItems: totalPages * 100
      }
    },
    { ETag: 'W/"page"' }
  );
}

function requestedUrls(fetchMock: FetchMock): readonly string[] {
  return fetchMock.mock.calls.map(([url]) => decodeURIComponent(url));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getAllPlantInstancesByBed', () => {
  it('requests a single page when the bed fits in one', async () => {
    const fetchMock = stubFetchSequence(page(['a', 'b'], 1, 1));

    const result = await getAllPlantInstancesByBed(BED_ID);

    expect(requestedUrls(fetchMock)).toEqual([pageUrl(1)]);
    expect(result.data.map((instance) => instance.id)).toEqual(['a', 'b']);
    expect(result).not.toHaveProperty('etag');
  });

  it('requests the remaining pages and joins them in page order', async () => {
    const fetchMock = stubFetchSequence(
      page(['a', 'b'], 1, 3),
      page(['c'], 2, 3),
      page(['d'], 3, 3)
    );

    const result = await getAllPlantInstancesByBed(BED_ID);

    expect(requestedUrls(fetchMock)).toEqual([
      pageUrl(1),
      pageUrl(2),
      pageUrl(3)
    ]);
    expect(result.data.map((instance) => instance.id)).toEqual([
      'a',
      'b',
      'c',
      'd'
    ]);
  });

  it('keeps the first copy of an instance repeated between pages', async () => {
    stubFetchSequence(page(['a', 'b'], 1, 2), page(['b', 'c'], 2, 2));

    const result = await getAllPlantInstancesByBed(BED_ID);

    expect(result.data.map((instance) => instance.id)).toEqual(['a', 'b', 'c']);
  });

  it('rejects when any page fails', async () => {
    stubFetchSequence(
      page(['a'], 1, 3),
      page(['b'], 2, 3),
      errorResponse(500, { message: 'Server error' })
    );

    await expect(getAllPlantInstancesByBed(BED_ID)).rejects.toThrow(ApiError);
  });
});
