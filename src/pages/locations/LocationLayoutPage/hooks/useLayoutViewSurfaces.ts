import { useMemo } from 'react';

import { resolveActiveBed } from './sowingSurfaces';
import { useLayoutTransplant } from './useLayoutTransplant';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import type { TransplantView } from './useTransplantView';
import { unplacedGroupsOf } from './unplacedGroups';
import { useUnplacedStroke } from './useUnplacedStroke';

export function useLayoutViewSurfaces(
  editor: LayoutEditor,
  placement: ReturnType<typeof useLayoutPlantPlacement>,
  locationId: string,
  view: TransplantView
) {
  const beds = editor.placedBeds;
  const unplacedStroke = useUnplacedStroke({
    beds,
    activeBedId: resolveActiveBed(beds, editor.selectedId)?.id ?? null,
    pattern: placement.brushPattern,
    markedCrops: placement.selectedUnplacedCrops,
    effectiveCropsByBed: placement.effectiveCropsByBed,
    placeUnplaced: placement.placeUnplaced,
    interaction: placement.interaction
  });
  const transplant = useLayoutTransplant({
    placement,
    beds,
    locationId,
    view
  });
  const unplacedCountByBed = useMemo(
    () =>
      new Map(
        [...placement.effectiveUnplacedByBed].map(([bedId, crops]) => [
          bedId,
          crops.length
        ])
      ),
    [placement.effectiveUnplacedByBed]
  );
  const unplacedGroups = useMemo(
    () => unplacedGroupsOf(beds, placement.effectiveUnplacedByBed),
    [beds, placement.effectiveUnplacedByBed]
  );
  return {
    beds,
    unplacedStroke,
    transplant,
    unplacedCountByBed,
    unplacedGroups
  };
}

export type LayoutViewSurfaces = ReturnType<typeof useLayoutViewSurfaces>;
