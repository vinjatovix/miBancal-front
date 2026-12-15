import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { getAnomalyOutlook } from '../../../../services/locations.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { ANOMALY_OUTLOOK_QUERY_DEFAULTS } from '../../../../shared/reactQuery/queryDefaults';
import type { AnomalyOutlook } from '../../../../types/Location/AnomalyOutlook';

export function useAnomalyOutlook(
  locationId: string,
  active: boolean
): UseQueryResult<AnomalyOutlook> {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: locationKeys.anomalyOutlook(userId, locationId),
    queryFn: () => getAnomalyOutlook(locationId),
    enabled: Boolean(userId && locationId) && active,
    ...ANOMALY_OUTLOOK_QUERY_DEFAULTS
  });
}
