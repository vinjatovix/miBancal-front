import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getBedList } from '../../../../services/beds.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';

export interface BedDepths {
  readonly depths: ReadonlyMap<string, number>;
  readonly isPending: boolean;
}

export function useBedDepths(locationId: string, isNeeded: boolean): BedDepths {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const { data, isLoading, failureCount } = useQuery({
    queryKey: bedKeys.list(userId, { locationId }),
    queryFn: () => getBedList({ locationId, include: 'location' }),
    enabled: Boolean(userId && locationId) && isNeeded
  });
  const depths = useMemo(
    () => new Map((data ?? []).map(({ id, depth }) => [id, depth])),
    [data]
  );
  return { depths, isPending: isLoading && failureCount === 0 };
}
