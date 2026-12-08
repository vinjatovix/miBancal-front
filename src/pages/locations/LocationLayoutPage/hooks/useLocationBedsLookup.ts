import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getBedList } from '../../../../services/beds.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import type { BedEnvironment } from '../../../../types/Bed/Bed';

export interface LocationBedInfo {
  readonly id: string;
  readonly name: string;
  readonly environment: BedEnvironment;
}

export interface UseLocationBedsLookupResult {
  readonly beds: readonly LocationBedInfo[];
  readonly bedsById: ReadonlyMap<string, LocationBedInfo>;
  readonly isLoading: boolean;
}

interface NamedBed {
  readonly id: string;
  readonly name: string;
  readonly environment?: BedEnvironment | null;
}

const NO_BEDS: readonly NamedBed[] = [];

function toBedInfo(bed: NamedBed): LocationBedInfo {
  return {
    id: bed.id,
    name: bed.name,
    environment: bed.environment ?? 'outdoor'
  };
}

export function useLocationBedsLookup(
  locationId: string,
  layoutBeds: readonly NamedBed[] = NO_BEDS,
  active = true
): UseLocationBedsLookupResult {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const { data: bedsFromApi, isLoading } = useQuery({
    queryKey: bedKeys.list(userId, { locationId }),
    queryFn: () => getBedList({ locationId, include: 'location' }),
    enabled: Boolean(userId && locationId) && active
  });

  const bedsById = useMemo(() => {
    const map = new Map<string, LocationBedInfo>();
    for (const bed of [...layoutBeds, ...(bedsFromApi ?? NO_BEDS)]) {
      map.set(bed.id, toBedInfo(bed));
    }
    return map;
  }, [layoutBeds, bedsFromApi]);

  const beds = useMemo(() => Array.from(bedsById.values()), [bedsById]);

  return { beds, bedsById, isLoading };
}
