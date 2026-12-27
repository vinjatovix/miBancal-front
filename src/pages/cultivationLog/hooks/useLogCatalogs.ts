import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getGardenInputCatalog } from '../../../services/gardenInputs.service';
import { useAnomalyCatalog } from '../../../shared/hooks/useAnomalyCatalog';
import { gardenInputKeys } from '../../../shared/reactQuery/gardenInputKeys';
import { QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import type { AnomalySummary } from '../../../types/Anomaly/Anomaly';
import type { GardenInputSummary } from '../../../types/GardenInput/GardenInput';
import type { LogCatalog } from '../utils/logNames';

export interface LogCatalogNeeds {
  readonly gardenInputs: boolean;
  readonly anomalies: boolean;
}

export interface LogCatalogs {
  readonly gardenInputs: LogCatalog<GardenInputSummary>;
  readonly anomalies: LogCatalog<AnomalySummary>;
}

function useCatalog<T extends { readonly slug: string }>(
  query: UseQueryResult<readonly T[]>,
  isActive: (item: T) => boolean,
  isWanted: boolean
): LogCatalog<T> {
  const { data, error, isPending, refetch } = query;
  return useMemo(() => {
    const items = (data ?? []).filter(isActive);
    return {
      items,
      bySlug: new Map(items.map((item) => [item.slug, item])),
      isLoading: isWanted && isPending && data === undefined && !error,
      error: data === undefined ? error : null,
      retry: () => void refetch()
    };
  }, [data, error, isPending, refetch, isActive, isWanted]);
}

function isActiveInput(input: GardenInputSummary): boolean {
  return input.status === 'active';
}

function isActiveAnomaly(anomaly: AnomalySummary): boolean {
  return anomaly.status === 'ACTIVE';
}

export function useLogCatalogs(needs: LogCatalogNeeds): LogCatalogs {
  const inputsQuery = useQuery({
    queryKey: gardenInputKeys.catalog(),
    queryFn: getGardenInputCatalog,
    enabled: needs.gardenInputs,
    ...QUERY_DEFAULTS
  });
  const anomaliesQuery = useAnomalyCatalog(needs.anomalies);
  return {
    gardenInputs: useCatalog(inputsQuery, isActiveInput, needs.gardenInputs),
    anomalies: useCatalog(anomaliesQuery, isActiveAnomaly, needs.anomalies)
  };
}
