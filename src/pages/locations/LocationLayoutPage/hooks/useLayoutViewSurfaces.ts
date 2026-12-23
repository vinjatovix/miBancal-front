import { useMemo } from 'react';

import { useToast } from '../../../../shared/toast/useToast';
import { useLayoutTransplant } from './useLayoutTransplant';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import { useUnplacedCropPlacement } from './useUnplacedCropPlacement';

export function useLayoutViewSurfaces(
  editor: LayoutEditor,
  placement: ReturnType<typeof useLayoutPlantPlacement>,
  locationId: string
) {
  const beds = editor.placedBeds;
  const { showErrorToast } = useToast();
  const unplaced = useUnplacedCropPlacement({
    beds,
    effectiveCropsByBed: placement.effectiveCropsByBed,
    effectiveUnplacedByBed: placement.effectiveUnplacedByBed,
    placeUnplaced: placement.placeUnplaced,
    onAnnounceError: (message) => showErrorToast(null, message),
    interaction: placement.interaction
  });
  const transplant = useLayoutTransplant({ placement, beds, locationId });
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
  const shortcuts = {
    isPlacingUnplaced: unplaced.isPlacing,
    onCancelUnplacedPlacement: unplaced.cancel,
    isTransplantPlacing: transplant.isPlacing,
    onTransplantEscape: transplant.escape
  };
  return { beds, unplaced, transplant, unplacedCountByBed, shortcuts };
}

export type LayoutViewSurfaces = ReturnType<typeof useLayoutViewSurfaces>;
