import { useCallback } from 'react';

import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';

interface UseSeedAndMarkCommandsParams {
  readonly interaction: LayoutInteraction;
  readonly effectiveUnplacedByBed: ReadonlyMap<string, readonly UnplacedCrop[]>;
  readonly removeCrops: (ids: readonly string[]) => void;
  readonly selectCropIds: (ids: ReadonlySet<string>) => void;
}

export function useSeedAndMarkCommands({
  interaction: { dispatch },
  effectiveUnplacedByBed,
  removeCrops,
  selectCropIds
}: UseSeedAndMarkCommandsParams) {
  const removeSeed = useCallback(
    (seedId: string, keepIds: ReadonlySet<string>) => {
      removeCrops([seedId]);
      selectCropIds(keepIds);
    },
    [removeCrops, selectCropIds]
  );

  const markUnplaced = useCallback(
    (bedId: string, cropIds: readonly string[]) =>
      dispatch({
        type: INTERACTION_EVENTS.unplacedCropsMarked,
        bedId,
        cropIds,
        unplacedInBed: new Set(
          effectiveUnplacedByBed.get(bedId)?.map(({ id }) => id)
        )
      }),
    [dispatch, effectiveUnplacedByBed]
  );

  return { removeSeed, markUnplaced };
}
