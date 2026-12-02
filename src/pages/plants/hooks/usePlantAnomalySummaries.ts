import {
  skipToken,
  useQuery,
  type UseQueryResult
} from '@tanstack/react-query';

import { getAnomalySummariesBySlugs } from '../../../services/anomalies.service';
import { toSortedUniqueSlugs } from '../../../services/anomalyListQuery';
import { anomalyKeys } from '../../../shared/reactQuery/anomalyKeys';
import { QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import { useAnomalyRoleScope } from '../../../shared/reactQuery/useAnomalyRoleScope';
import type { AnomalySummary } from '../../../types/Anomaly/Anomaly';

export function usePlantAnomalySummaries(
  slugs: readonly string[] | undefined
): UseQueryResult<AnomalySummary[]> {
  const scope = useAnomalyRoleScope();
  const sortedSlugs = toSortedUniqueSlugs(slugs ?? []);

  return useQuery({
    queryKey: anomalyKeys.bySlugs(sortedSlugs, scope),
    queryFn:
      sortedSlugs.length > 0
        ? () => getAnomalySummariesBySlugs(sortedSlugs)
        : skipToken,
    ...QUERY_DEFAULTS
  });
}
