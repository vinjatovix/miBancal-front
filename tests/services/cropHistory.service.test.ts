import { afterEach, describe, expect, it, vi } from 'vitest';

import { getCropHistory } from '../../src/services/cropHistory.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import {
  buildCropHistoryEntry,
  buildCropHistoryPage
} from '../fixtures/plantInstances/buildCropHistoryEntry';
import {
  API_URL,
  okResponse,
  requestUrls,
  stubFetchByRequest,
  stubFetchError,
  stubFetchOk
} from '../test-utils/stubFetch';

function bedIdsFrom(count: number): string[] {
  return Array.from(
    { length: count },
    (_, index) => `bed-${String(index).padStart(3, '0')}`
  );
}

function pageOf(url: string): number {
  return Number(/pagination\[page]=(\d+)/.exec(url)?.[1]);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getCropHistory', () => {
  it('requests the exact URL of the kept crops', async () => {
    const stay = buildCropHistoryEntry();
    const fetchMock = stubFetchOk(buildCropHistoryPage([stay]));

    const stays = await getCropHistory(['b2', 'b1', 'b2'], 'kept');

    expect(requestUrls(fetchMock)).toEqual([
      `${API_URL}/api/v1/plant-instances/history?filter[bedId][in]=b1,b2&pagination[page]=1&pagination[limit]=500`
    ]);
    expect(stays).toEqual([stay]);
  });

  it('splits 101 beds into two groups', async () => {
    const fetchMock = stubFetchOk(buildCropHistoryPage([]));
    const bedIds = bedIdsFrom(101);

    await getCropHistory(bedIds, 'discarded');

    const urls = requestUrls(fetchMock);
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain(
      `filter[bedId][in]=${bedIds.slice(0, 100).join(',')}&`
    );
    expect(urls[1]).toContain(`filter[bedId][in]=${bedIds[100]}&`);
  });

  it('reads every page', async () => {
    const fetchMock = stubFetchByRequest((url) =>
      okResponse(
        buildCropHistoryPage(
          [buildCropHistoryEntry({ plantInstanceId: `crop-${pageOf(url)}` })],
          pageOf(url),
          3
        )
      )
    );

    const stays = await getCropHistory(['b1'], 'kept');

    expect(requestUrls(fetchMock).map(pageOf)).toEqual([1, 2, 3]);
    expect(stays.map((stay) => stay.plantInstanceId)).toEqual([
      'crop-1',
      'crop-2',
      'crop-3'
    ]);
  });

  it('makes no request without beds', async () => {
    const fetchMock = stubFetchOk(buildCropHistoryPage([]));

    await expect(getCropHistory([], 'kept')).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps one copy of a repeated stay and every different stay', async () => {
    const stay = buildCropHistoryEntry();
    const inOtherBed = buildCropHistoryEntry({ bedId: 'other-bed' });
    const later = buildCropHistoryEntry({ enteredAt: '2026-06-01' });
    stubFetchOk(
      buildCropHistoryPage([stay, buildCropHistoryEntry(), inOtherBed, later])
    );

    await expect(getCropHistory(['b1'], 'kept')).resolves.toEqual([
      stay,
      inOtherBed,
      later
    ]);
  });

  it('rejects when a page fails', async () => {
    stubFetchError(500, { message: 'Server error' });

    await expect(getCropHistory(['b1'], 'kept')).rejects.toThrow(ApiError);
  });
});
