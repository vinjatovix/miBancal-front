import { useMemo } from 'react';
import { skipToken, useQuery } from '@tanstack/react-query';

import { getAnomalyList } from '../../../services/anomalies.service';
import type {
  AnomalyField,
  AnomalyListRequest
} from '../../../services/anomalyListQuery';
import { PAGINATION_LIMIT_MAX } from '../../../services/listQuery';
import { anomalyKeys } from '../../../shared/reactQuery/anomalyKeys';
import { QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import { useAnomalyRoleScope } from '../../../shared/reactQuery/useAnomalyRoleScope';

const INDICATED_ANOMALIES_FIELDS: readonly AnomalyField[] = [
  'id',
  'slug',
  'name',
  'category'
];

export function useAnomaliesForGardenInput(inputSlug?: string) {
  const scope = useAnomalyRoleScope();
  const request: AnomalyListRequest = useMemo(
    () => ({
      filters: { remedy: inputSlug },
      pagination: { page: 1, limit: PAGINATION_LIMIT_MAX },
      sort: { field: 'name', direction: 'asc' },
      fields: INDICATED_ANOMALIES_FIELDS
    }),
    [inputSlug]
  );

  return useQuery({
    queryKey: anomalyKeys.list(request, scope),
    queryFn: inputSlug ? () => getAnomalyList(request) : skipToken,
    ...QUERY_DEFAULTS
  });
}
