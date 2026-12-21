import type { Query, QueryClient } from '@tanstack/react-query';
import type { CropHistoryKind } from '../../services/cropHistoryListQuery';
import { sortedUniqueIds } from '../utils/sortedUniqueIds';
import { bedKeys } from './bedKeys';
import { locationKeys } from './locationKeys';

export const plantInstanceKeys = {
  all: (userId: string) => ['plant-instances', userId] as const,
  lists: (userId: string) =>
    [...plantInstanceKeys.all(userId), 'list'] as const,
  byBeds: (userId: string, bedIds: readonly string[]) =>
    [
      ...plantInstanceKeys.lists(userId),
      { bedIds: sortedUniqueIds(bedIds) }
    ] as const,
  history: (userId: string, bedIds: readonly string[], kind: CropHistoryKind) =>
    [
      ...plantInstanceKeys.lists(userId),
      { bedIds: sortedUniqueIds(bedIds), kind }
    ] as const
};

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

const BED_LIST_KEY_INDEX = plantInstanceKeys.lists('').length;

function listedBedIds(query: Query): readonly string[] {
  const filter: unknown = query.queryKey[BED_LIST_KEY_INDEX];
  if (typeof filter !== 'object' || filter === null || !('bedIds' in filter)) {
    return [];
  }
  const { bedIds } = filter;
  return Array.isArray(bedIds) ? bedIds.filter(isString) : [];
}

export function invalidateBedCrops(
  queryClient: QueryClient,
  userId: string,
  bedIds: readonly string[]
): Promise<void> {
  const changedBedIds = new Set(bedIds);
  if (changedBedIds.size === 0) return Promise.resolve();
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: plantInstanceKeys.lists(userId),
      predicate: (query) =>
        listedBedIds(query).some((bedId) => changedBedIds.has(bedId))
    }),
    queryClient.invalidateQueries({ queryKey: locationKeys.layouts() }),
    queryClient.invalidateQueries({
      queryKey: bedKeys.withCrops(userId),
      exact: true
    })
  ]).then(() => undefined);
}
