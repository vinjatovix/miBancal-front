import { useCallback, useEffect, useMemo } from 'react';

import type { BedOption } from '../../../shared/utils/gardenLookup';
import type { LocationPermission } from '../../../types/Location/Location';
import type { LogGarden } from '../../cultivationLog/hooks/useLogGarden';
import { isBedInGardens } from '../utils/gardenFilter';
import { focusJournalTitle } from '../utils/journalFocus';
import type { UseJournalSearchReturn } from './useJournalSearch';

export interface UseJournalGardenFilterReturn {
  readonly isOffered: boolean;
  readonly beds: readonly BedOption[];
  readonly bedIds: ReadonlySet<string>;
  readonly choose: (permission: LocationPermission | undefined) => void;
  readonly seeAll: () => void;
}

export function useJournalGardenFilter(
  { permission, bedId, setPermission }: UseJournalSearchReturn,
  { beds, bedsById, cropsById, locationsById }: LogGarden
): UseJournalGardenFilterReturn {
  const hasSharedGardens = locationsById.size > 0;

  const offeredBeds = useMemo(
    () => beds.filter((bed) => isBedInGardens(bed, permission)),
    [beds, permission]
  );
  const bedIds = useMemo(
    () => new Set(offeredBeds.map((bed) => bed.id)),
    [offeredBeds]
  );

  const change = useCallback(
    (
      next: LocationPermission | undefined,
      options?: { readonly replace: boolean }
    ) => {
      const isBedKept = (id: string) => {
        const bed = bedsById.get(id);
        return bed !== undefined && isBedInGardens(bed, next);
      };
      const isCropKept = (id: string) => {
        const crop = cropsById.get(id);
        return crop !== undefined && isBedKept(crop.bedId);
      };
      setPermission(next, { isBedKept, isCropKept }, options);
    },
    [bedsById, cropsById, setPermission]
  );

  const chosenBed = bedId === undefined ? undefined : bedsById.get(bedId);
  const isBedOutside =
    chosenBed !== undefined && !isBedInGardens(chosenBed, permission);

  useEffect(() => {
    if (isBedOutside) change(permission, { replace: true });
  }, [isBedOutside, permission, change]);

  const choose = useCallback(
    (next: LocationPermission | undefined) => {
      change(next);
      if (next === undefined && !hasSharedGardens) focusJournalTitle();
    },
    [change, hasSharedGardens]
  );

  const seeAll = useCallback(() => {
    change(undefined);
    focusJournalTitle();
  }, [change]);

  return {
    isOffered: permission !== undefined || hasSharedGardens,
    beds: offeredBeds,
    bedIds,
    choose,
    seeAll
  };
}
