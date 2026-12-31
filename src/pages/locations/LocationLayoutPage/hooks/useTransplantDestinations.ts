import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { getBedList } from '../../../../services/beds.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { useDebounce } from '../../../../shared/hooks/usePlantSearch';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import type { Bed } from '../../../../types/Bed/Bed';
import { useSharedLocation } from './sharedLocation';
import {
  bedsOfSharedLocation,
  buildDestinationGroups
} from './transplantDestinations';

export const DESTINATION_SEARCH_DELAY_MS = 300;

export interface UseTransplantDestinationsParams {
  readonly enabled: boolean;
  readonly currentLocationId: string;
  readonly layoutBeds: readonly ResolvedBed[];
  readonly selectionBedIds: ReadonlySet<string>;
  readonly selectedId: string | null;
}

const NO_BEDS: readonly Bed[] = [];

export function useTransplantDestinations({
  enabled,
  currentLocationId,
  layoutBeds,
  selectionBedIds,
  selectedId
}: UseTransplantDestinationsParams) {
  const sharedLocation = useSharedLocation();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [search, setSearch] = useState('');
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const debouncedSearch = useDebounce(search, DESTINATION_SEARCH_DELAY_MS);

  const query = useQuery({
    queryKey: bedKeys.withLocation(userId),
    queryFn: () => getBedList({ include: 'location' }),
    enabled: enabled && Boolean(userId) && sharedLocation === null
  });
  const ownBeds = query.data ?? NO_BEDS;
  const beds = useMemo(
    () =>
      sharedLocation
        ? bedsOfSharedLocation(layoutBeds, sharedLocation)
        : ownBeds,
    [sharedLocation, layoutBeds, ownBeds]
  );

  const { groups, hasMatches } = useMemo(
    () =>
      buildDestinationGroups({
        beds,
        currentLocationId,
        selectionBedIds,
        removedIds,
        text: debouncedSearch,
        selectedId
      }),
    [
      beds,
      currentLocationId,
      selectionBedIds,
      removedIds,
      debouncedSearch,
      selectedId
    ]
  );

  const removeDestination = useCallback((bedId: string) => {
    setRemovedIds((current) => new Set([...current, bedId]));
  }, []);

  const isLoading = sharedLocation === null && query.isPending;

  return {
    query,
    isLoading,
    groups,
    hasMatches,
    search,
    setSearch,
    removeDestination
  };
}
