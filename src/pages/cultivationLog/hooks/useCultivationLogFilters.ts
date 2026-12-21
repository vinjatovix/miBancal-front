import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  countLogFilters,
  readLogFilters,
  writeLogFilters,
  type CultivationLogFilters
} from '../utils/cultivationLogFilters';

export interface UseCultivationLogFiltersReturn {
  readonly filters: CultivationLogFilters;
  readonly activeFilterCount: number;
  readonly hasActiveFilters: boolean;
  readonly setFilters: (filters: CultivationLogFilters) => void;
  readonly clearFilters: () => void;
}

export function useCultivationLogFilters(): UseCultivationLogFiltersReturn {
  const [searchParams, setSearchParams] = useSearchParams();
  const { filters, isClean } = useMemo(
    () => readLogFilters(searchParams),
    [searchParams]
  );

  useEffect(() => {
    if (isClean) return;
    setSearchParams(writeLogFilters(filters), { replace: true });
  }, [isClean, filters, setSearchParams]);

  const setFilters = useCallback(
    (next: CultivationLogFilters) => setSearchParams(writeLogFilters(next)),
    [setSearchParams]
  );
  const clearFilters = useCallback(
    () => setSearchParams(new URLSearchParams()),
    [setSearchParams]
  );

  const activeFilterCount = countLogFilters(filters);
  return {
    filters,
    activeFilterCount,
    hasActiveFilters: activeFilterCount > 0,
    setFilters,
    clearFilters
  };
}
