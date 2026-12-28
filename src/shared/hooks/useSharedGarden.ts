import { useQueries, useQuery } from '@tanstack/react-query';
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

const NO_LOCATIONS: readonly Location[] = [];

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

  const bedResults = useQueries({ queries: bedQueriesOptions });

  const beds = useMemo(
    () =>
      bedResults
        .flatMap((result) => result.data ?? [])
        .filter((bed) => bed.deleted !== true),
    [bedResults]
  );

  const isLoading =
    (locationsQuery.isPending && locationsQuery.error === null) ||
    bedResults.some((result) => result.isPending && result.error === null);

  const error =
    locationsQuery.data === undefined
      ? locationsQuery.error
      : (bedResults.find(
          (result) => result.data === undefined && result.error !== null
        )?.error ?? null);

  const retry = useCallback(() => {
    if (locationsQuery.error !== null) {
      void locationsQuery.refetch();
    }
    for (const result of bedResults) {
      if (result.error !== null) {
        void result.refetch();
      }
    }
  }, [locationsQuery, bedResults]);

  return useMemo(
    () => ({
      locationsById,
      beds,
      isLoading,
      error,
      retry
    }),
    [locationsById, beds, isLoading, error, retry]
  );
}
