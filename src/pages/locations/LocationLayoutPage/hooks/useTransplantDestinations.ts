import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { getBedList } from '../../../../services/beds.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { useDebounce } from '../../../../shared/hooks/usePlantSearch';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import type { Bed } from '../../../../types/Bed/Bed';
import { buildDestinationGroups } from './transplantDestinations';

export const DESTINATION_SEARCH_DELAY_MS = 300;

export interface UseTransplantDestinationsParams {
  readonly enabled: boolean;
  readonly currentLocationId: string;
  readonly selectionBedIds: ReadonlySet<string>;
}

const NO_BEDS: readonly Bed[] = [];

export function useTransplantDestinations({
  enabled,
  currentLocationId,
  selectionBedIds
}: UseTransplantDestinationsParams) {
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
    enabled: enabled && Boolean(userId)
  });
  const beds = query.data ?? NO_BEDS;

  const groups = useMemo(
    () =>
      buildDestinationGroups(
        beds,
        currentLocationId,
        selectionBedIds,
        debouncedSearch,
        removedIds
      ),
    [beds, currentLocationId, selectionBedIds, debouncedSearch, removedIds]
  );

  const removeDestination = useCallback((bedId: string) => {
    setRemovedIds((current) => new Set([...current, bedId]));
  }, []);

  return { query, groups, search, setSearch, removeDestination };
}
