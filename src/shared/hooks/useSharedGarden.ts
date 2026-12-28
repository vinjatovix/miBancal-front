import {
  useQueries,
  useQuery,
  type UseQueryResult
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { getBedList } from '../../services/beds.service';
import { getAllLocations } from '../../services/locations.service';
import type { Bed } from '../../types/Bed/Bed';
import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../types/Location/Location';
import { useAuth } from '../auth/useAuth';
import { bedKeys } from '../reactQuery/bedKeys';
import { locationKeys } from '../reactQuery/locationKeys';
import { LOCATION_QUERY_DEFAULTS } from '../reactQuery/queryDefaults';

export interface SharedGarden {
  readonly locationsById: ReadonlyMap<string, Location>;
  readonly beds: readonly Bed[];
  readonly isLoading: boolean;
  readonly error: unknown;
  readonly retry: () => void;
}

interface SharedBeds {
  readonly beds: readonly Bed[];
  readonly isLoading: boolean;
  readonly error: unknown;
  readonly failedReads: readonly (() => unknown)[];
}

const NO_LOCATIONS: readonly Location[] = [];

function isWaiting(query: UseQueryResult): boolean {
  return query.isPending && query.error === null;
}

function failureOf(query: UseQueryResult): unknown {
  return query.data === undefined ? query.error : null;
}

function combineSharedBeds(
  results: UseQueryResult<readonly Bed[]>[]
): SharedBeds {
  return {
    beds: results
      .flatMap((result) => result.data ?? [])
      .filter((bed) => bed.deleted !== true)
      .map((bed) => ({ ...bed, permission: LOCATION_PERMISSIONS.editor })),
    isLoading: results.some(isWaiting),
    error: results.map(failureOf).find((failure) => failure !== null) ?? null,
    failedReads: results
      .filter((result) => result.isError)
      .map((result) => result.refetch)
  };
}

export function useSharedGarden(): SharedGarden {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const locationsQuery = useQuery({
    queryKey: locationKeys.everyPage(userId),
    queryFn: getAllLocations,
    enabled: Boolean(userId),
    ...LOCATION_QUERY_DEFAULTS
  });

  const locations = locationsQuery.data ?? NO_LOCATIONS;
  const sharedLocations = useMemo(
    () =>
      locations.filter((loc) => loc.permission === LOCATION_PERMISSIONS.editor),
    [locations]
  );

  const locationsById = useMemo(
    () => new Map(sharedLocations.map((loc) => [loc.id, loc])),
    [sharedLocations]
  );

  const bedQueriesOptions = useMemo(
    () =>
      sharedLocations.map((loc) => ({
        queryKey: bedKeys.withCrops(userId, loc.id),
        queryFn: () =>
          getBedList({
            locationId: loc.id,
            include: 'location,plantInstances'
          }),
        enabled: Boolean(userId && loc.id),
        ...LOCATION_QUERY_DEFAULTS
      })),
    [sharedLocations, userId]
  );

  const {
    beds,
    isLoading: areBedsLoading,
    error: bedsError,
    failedReads
  } = useQueries({ queries: bedQueriesOptions, combine: combineSharedBeds });

  const isLoading = isWaiting(locationsQuery) || areBedsLoading;
  const error = failureOf(locationsQuery) ?? bedsError;

  const { isError: haveLocationsFailed, refetch: refetchLocations } =
    locationsQuery;
  const retry = useCallback(() => {
    if (haveLocationsFailed) void refetchLocations();
    for (const readAgain of failedReads) void readAgain();
  }, [haveLocationsFailed, refetchLocations, failedReads]);

  return useMemo(
    () => ({ locationsById, beds, isLoading, error, retry }),
    [locationsById, beds, isLoading, error, retry]
  );
}
