import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  countActiveFilters,
  parseAgendaFilters,
  serializeAgendaFilters,
  type AgendaFilters
} from '../utils/agendaFilters';

export type BedCheck =
  | { readonly status: 'loading' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'ready'; readonly ids: readonly string[] };

export function useBedCheck(lookup: {
  readonly status: 'loading' | 'error' | 'success';
  readonly beds: readonly { id: string }[];
}): BedCheck {
  const { status, beds } = lookup;
  return useMemo<BedCheck>(() => {
    if (status === 'success') {
      return { status: 'ready', ids: beds.map((bed) => bed.id) };
    }
    return status === 'loading' ? { status } : { status: 'unavailable' };
  }, [status, beds]);
}

export interface UseAgendaFiltersReturn {
  readonly filters: AgendaFilters;
  readonly query?: AgendaFilters;
  readonly hasActiveFilters: boolean;
  readonly activeFilterCount: number;
  readonly setFilters: (filters: AgendaFilters) => void;
  readonly clearFilters: () => void;
}

function checkedBedIds(bedCheck: BedCheck): readonly string[] | undefined {
  return bedCheck.status === 'ready' ? bedCheck.ids : undefined;
}

function isWaitingForBeds(filters: AgendaFilters, bedCheck: BedCheck): boolean {
  return filters.bedId !== undefined && bedCheck.status === 'loading';
}

export function useAgendaFilters(bedCheck: BedCheck): UseAgendaFiltersReturn {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeBedIds = checkedBedIds(bedCheck);
  const { filters, discarded } = useMemo(
    () => parseAgendaFilters(searchParams, activeBedIds),
    [searchParams, activeBedIds]
  );

  useEffect(() => {
    if (discarded.length === 0) return;
    setSearchParams(serializeAgendaFilters(filters), { replace: true });
  }, [discarded, filters, setSearchParams]);

  const setFilters = useCallback(
    (next: AgendaFilters) => setSearchParams(serializeAgendaFilters(next)),
    [setSearchParams]
  );

  const clearFilters = useCallback(
    () => setSearchParams(new URLSearchParams()),
    [setSearchParams]
  );

  const activeFilterCount = countActiveFilters(filters);

  return {
    filters,
    query: isWaitingForBeds(filters, bedCheck) ? undefined : filters,
    hasActiveFilters: activeFilterCount > 0,
    activeFilterCount,
    setFilters,
    clearFilters
  };
}
