import { skipToken, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getAnomalySummariesBySlugs } from '../../../services/anomalies.service';
import { toSortedUniqueSlugs } from '../../../services/anomalyListQuery';
import { anomalyKeys } from '../../../shared/reactQuery/anomalyKeys';
import { QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import { useAnomalyRoleScope } from '../../../shared/reactQuery/useAnomalyRoleScope';
import type { AnomalySummary } from '../../../types/Anomaly/Anomaly';
import type { ReminderView } from '../utils/reminderView';

const EMPTY_ANOMALY_MAP: ReadonlyMap<string, AnomalySummary> = new Map();

export function useReminderAnomalies(
  views: readonly ReminderView[]
): ReadonlyMap<string, AnomalySummary> {
  const scope = useAnomalyRoleScope();

  const sortedSlugs = useMemo(() => {
    const slugs = views
      .map((view) => view.anomalySlug)
      .filter(
        (slug): slug is string => typeof slug === 'string' && slug.length > 0
      );
    return toSortedUniqueSlugs(slugs);
  }, [views]);

  const query = useQuery({
    queryKey: anomalyKeys.bySlugs(sortedSlugs, scope),
    queryFn:
      sortedSlugs.length > 0
        ? () => getAnomalySummariesBySlugs(sortedSlugs)
        : skipToken,
    ...QUERY_DEFAULTS
  });

  return useMemo(() => {
    if (!query.data) return EMPTY_ANOMALY_MAP;
    return new Map(query.data.map((item) => [item.slug, item]));
  }, [query.data]);
}
