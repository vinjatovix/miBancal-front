import type { UseQueryResult } from '@tanstack/react-query';

export interface LayoutCatalogStatus {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly retry: () => void;
}

export function combineCatalogStatus(
  results: readonly UseQueryResult<unknown>[]
): LayoutCatalogStatus {
  const failed = results.filter((result) => result.isError);
  return {
    isLoading: results.some((result) => result.isLoading),
    isError: failed.length > 0,
    error: failed[0]?.error ?? null,
    retry: () => {
      for (const result of failed) void result.refetch();
    }
  };
}

export function resolvedEntries<T>(
  ids: readonly string[],
  results: readonly UseQueryResult<T>[]
): ReadonlyMap<string, T> {
  const entries = new Map<string, T>();
  results.forEach((result, index) => {
    if (result.data !== undefined) entries.set(ids[index], result.data);
  });
  return entries;
}
