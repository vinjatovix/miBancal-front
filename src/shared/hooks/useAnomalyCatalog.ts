import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { getAnomalyCatalogSummaries } from '../../services/anomalies.service';
import { anomalyKeys } from '../reactQuery/anomalyKeys';
import { QUERY_DEFAULTS } from '../reactQuery/queryDefaults';
import { useAnomalyRoleScope } from '../reactQuery/useAnomalyRoleScope';
import type { AnomalySummary } from '../../types/Anomaly/Anomaly';

export function useAnomalyCatalog(
  enabled = true
): UseQueryResult<AnomalySummary[]> {
  const scope = useAnomalyRoleScope();

  return useQuery({
    queryKey: anomalyKeys.catalog(scope),
    queryFn: getAnomalyCatalogSummaries,
    enabled,
    ...QUERY_DEFAULTS
  });
}
