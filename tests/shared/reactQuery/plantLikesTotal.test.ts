import { QueryClient, type QueryKey } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import type { PlantListRequest } from '../../../src/services/plantListQuery';
import { plantKeys } from '../../../src/shared/reactQuery/plantKeys';
import {
  rememberLikesTotal,
  withRecentLikesTotal,
  writeLikesTotal
} from '../../../src/shared/reactQuery/plantLikesTotal';
import type { PaginatedResponse } from '../../../src/types/api';
import type { Plant, PlantListItem } from '../../../src/types/Plants/Plant';
import { buildPlant } from '../../fixtures/plants/buildPlant';
import { listPlantsResponse } from '../../fixtures/plants/listPlants';

const PLANT_ID = 'p-1';
const OTHER_PLANT_ID = 'p-2';
const DETAIL_KEY = plantKeys.detail('zinnia', 'public');
const READ_AT = 1_700_000_000_000;

function buildRequest(page: number): PlantListRequest {
  return {
    filters: {},
    pagination: { page, limit: 25 },
    sort: { field: 'name', direction: 'asc' }
  };
}

const PUBLIC_LIST_KEY = plantKeys.list(buildRequest(1), 'public');
const ADMIN_LIST_KEY = plantKeys.list(buildRequest(2), 'admin');

function buildList(): PaginatedResponse<PlantListItem> {
  return {
    ...listPlantsResponse,
    data: [
      buildPlant({ id: PLANT_ID, likesCount: 5 }),
      buildPlant({ id: OTHER_PLANT_ID, likesCount: 9 })
    ]
  };
}

function seededClient(): QueryClient {
  const client = new QueryClient();
  client.setQueryData(
    DETAIL_KEY,
    buildPlant({ id: PLANT_ID, slug: 'zinnia', likesCount: 5 }),
    { updatedAt: READ_AT }
  );
  client.setQueryData(PUBLIC_LIST_KEY, buildList(), { updatedAt: READ_AT });
  client.setQueryData(ADMIN_LIST_KEY, buildList(), { updatedAt: READ_AT });
  return client;
}

function likesInList(client: QueryClient, key: QueryKey) {
  return client
    .getQueryData<PaginatedResponse<PlantListItem>>(key)
    ?.data.map((plant) => plant.likesCount);
}

describe('writeLikesTotal', () => {
  it('changes the plant read by slug and every list that contains it', () => {
    const client = seededClient();

    writeLikesTotal(client, PLANT_ID, 6);

    expect(client.getQueryData<Plant>(DETAIL_KEY)?.likesCount).toBe(6);
    expect(likesInList(client, PUBLIC_LIST_KEY)).toEqual([6, 9]);
    expect(likesInList(client, ADMIN_LIST_KEY)).toEqual([6, 9]);
  });

  it('keeps the age of the stored data', () => {
    const client = seededClient();

    writeLikesTotal(client, PLANT_ID, 6);

    expect(client.getQueryState(DETAIL_KEY)?.dataUpdatedAt).toBe(READ_AT);
    expect(client.getQueryState(PUBLIC_LIST_KEY)?.dataUpdatedAt).toBe(READ_AT);
  });

  it('keeps a list waiting for its reread without reading it now', async () => {
    const client = seededClient();
    const readList = vi.fn(() => Promise.resolve(buildList()));
    client.setQueryDefaults(PUBLIC_LIST_KEY, { queryFn: readList });
    await client.invalidateQueries({
      queryKey: PUBLIC_LIST_KEY,
      refetchType: 'none'
    });

    writeLikesTotal(client, PLANT_ID, 6);

    expect(likesInList(client, PUBLIC_LIST_KEY)).toEqual([6, 9]);
    expect(client.getQueryState(PUBLIC_LIST_KEY)?.isInvalidated).toBe(true);
    expect(client.getQueryState(ADMIN_LIST_KEY)?.isInvalidated).toBe(false);
    expect(readList).not.toHaveBeenCalled();
  });
});

describe('withRecentLikesTotal', () => {
  it.each([
    ['replaces the total before the change for 59 seconds', 59, 5, 6],
    ['trusts the total before the change after 61 seconds', 61, 5, 5],
    ['trusts a higher total of the API', 1, 8, 8],
    ['trusts a lower total of the API', 1, 3, 3]
  ])('%s', (_title, secondsAgo, totalOfApi, expected) => {
    const client = new QueryClient();
    vi.useFakeTimers({ now: READ_AT });
    rememberLikesTotal(client, PLANT_ID, { previous: 5, next: 6 });
    vi.setSystemTime(READ_AT + secondsAgo * 1000);

    const plant = withRecentLikesTotal(
      client,
      buildPlant({ id: PLANT_ID, likesCount: totalOfApi })
    );

    vi.useRealTimers();
    expect(plant.likesCount).toBe(expected);
  });

  it('returns the same plant without a remembered total', () => {
    const plant = buildPlant({ id: PLANT_ID, likesCount: 5 });

    expect(withRecentLikesTotal(new QueryClient(), plant)).toBe(plant);
  });
});
