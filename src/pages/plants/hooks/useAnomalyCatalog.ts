import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { getAnomalyCatalogSummaries } from '../../../services/anomalies.service';
import { anomalyKeys } from '../../../shared/reactQuery/anomalyKeys';
import { QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import { useAnomalyRoleScope } from '../../../shared/reactQuery/useAnomalyRoleScope';
import type { AnomalySummary } from '../../../types/Anomaly/Anomaly';

export function useAnomalyCatalog(): UseQueryResult<AnomalySummary[]> {
  const scope = useAnomalyRoleScope();

  return useQuery({
    queryKey: anomalyKeys.catalog(scope),
    queryFn: getAnomalyCatalogSummaries,
    ...QUERY_DEFAULTS
  });
}
