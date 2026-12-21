import { useQuery } from '@tanstack/react-query';

import { getBedList } from '../../../services/beds.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { bedKeys } from '../../../shared/reactQuery/bedKeys';
import { LOCATION_QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';

export function useJournalBedList() {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: bedKeys.withCrops(userId),
    queryFn: () => getBedList({ include: 'location,plantInstances' }),
    enabled: Boolean(userId),
    ...LOCATION_QUERY_DEFAULTS
  });
}
