import type { QueryClient, QueryKey } from '@tanstack/react-query';

import type { PaginatedResponse } from '../../types/api';
import type { Plant } from '../../types/Plants/Plant';
import { plantKeys } from './plantKeys';
import { QUERY_CACHE_TIMES } from './queryDefaults';

type LikedPlant = Pick<Plant, 'id' | 'likesCount'>;

export interface LikesTotalChange {
  readonly previous: number;
  readonly next: number;
}

interface StoredRead {
  readonly queryKey: QueryKey;
  readonly withTotal: (total: number) => unknown;
}

function findDetailsOf(client: QueryClient, plantId: string): StoredRead[] {
  return client
    .getQueriesData<LikedPlant>({ queryKey: plantKeys.details() })
    .flatMap(([queryKey, plant]) =>
      plant?.id === plantId
        ? {
            queryKey,
            withTotal: (total) => ({ ...plant, likesCount: total })
          }
        : []
    );
}

function findListsWith(client: QueryClient, plantId: string): StoredRead[] {
  return client
    .getQueriesData<PaginatedResponse<LikedPlant>>({
      queryKey: plantKeys.lists()
    })
    .flatMap(([queryKey, list]) =>
      list?.data.some((plant) => plant.id === plantId)
        ? {
            queryKey,
            withTotal: (total) => ({
              ...list,
              data: list.data.map((plant) =>
                plant.id === plantId ? { ...plant, likesCount: total } : plant
              )
            })
          }
        : []
    );
}

function findReadsOf(client: QueryClient, plantId: string): StoredRead[] {
  return [...findDetailsOf(client, plantId), ...findListsWith(client, plantId)];
}

export function writeLikesTotal(
  client: QueryClient,
  plantId: string,
  total: number
): void {
  for (const { queryKey, withTotal } of findReadsOf(client, plantId)) {
    const state = client.getQueryState(queryKey);
    client.setQueryData(queryKey, withTotal(total), {
      updatedAt: state?.dataUpdatedAt
    });
    if (state?.isInvalidated) {
      void client.invalidateQueries({
        queryKey,
        exact: true,
        refetchType: 'none'
      });
    }
  }
}

export function rememberLikesTotal(
  client: QueryClient,
  plantId: string,
  change: LikesTotalChange
): void {
  client.setQueryData(plantKeys.likesTotal(plantId), change);
}

export function withRecentLikesTotal<P extends LikedPlant>(
  client: QueryClient,
  plant: P
): P {
  const remembered = client.getQueryState<LikesTotalChange>(
    plantKeys.likesTotal(plant.id)
  );
  if (remembered?.data === undefined) return plant;
  const { previous, next } = remembered.data;
  const age = Date.now() - remembered.dataUpdatedAt;
  const isNotCountedYet =
    age < QUERY_CACHE_TIMES.ONE_MINUTE && plant.likesCount === previous;
  return isNotCountedYet ? { ...plant, likesCount: next } : plant;
}

export function withRecentLikesTotals<P extends LikedPlant>(
  client: QueryClient,
  list: PaginatedResponse<P>
): PaginatedResponse<P> {
  return {
    ...list,
    data: list.data.map((plant) => withRecentLikesTotal(client, plant))
  };
}
