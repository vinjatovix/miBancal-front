import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import type { BedEnvironment } from '../../../../types/Bed/Bed';

export type OutlookScope = 'all' | 'crops';

export interface OutlookFilterOption {
  readonly id: string;
  readonly name: string;
  readonly environment?: BedEnvironment | null;
}

export interface ThreatenedCropsFilterState {
  readonly scope: OutlookScope;
  readonly bedId: string | null;
  readonly availableBeds: readonly OutlookFilterOption[];
  readonly isIndoorScope: boolean;
}

export interface UseOutlookFiltersResult {
  readonly filterState: ThreatenedCropsFilterState;
  readonly setScope: (scope: OutlookScope) => void;
  readonly setBedId: (bedId: string | null) => void;
}

const NO_BEDS: readonly OutlookFilterOption[] = [];

function isIndoor(bed: OutlookFilterOption | undefined): boolean {
  return bed?.environment === 'indoor';
}

export function useOutlookFilters(
  availableBeds: readonly OutlookFilterOption[] = NO_BEDS
): UseOutlookFiltersResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const scope: OutlookScope =
    searchParams.get('scope') === 'crops' ? 'crops' : 'all';

  const rawBedId = searchParams.get('bed')?.trim() || null;
  const matchedBed = rawBedId
    ? availableBeds.find((bed) => bed.id === rawBedId)
    : undefined;
  const bedId = matchedBed?.id ?? null;

  const isIndoorScope =
    isIndoor(matchedBed) ||
    (availableBeds.length > 0 && availableBeds.every(isIndoor));

  const filterState: ThreatenedCropsFilterState = useMemo(
    () => ({ scope, bedId, availableBeds, isIndoorScope }),
    [scope, bedId, availableBeds, isIndoorScope]
  );

  const setScope = useCallback(
    (newScope: OutlookScope) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (newScope === 'crops') {
            next.set('scope', 'crops');
          } else {
            next.delete('scope');
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setBedId = useCallback(
    (newBedId: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const trimmed = newBedId?.trim();
          if (trimmed) {
            next.set('bed', trimmed);
          } else {
            next.delete('bed');
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  return { filterState, setScope, setBedId };
}
