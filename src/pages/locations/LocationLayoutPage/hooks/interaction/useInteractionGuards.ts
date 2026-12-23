import { useCallback, useMemo } from 'react';

import type { LocationLayoutResponse } from '../../../../../types/Location/LocationLayout';
import type { LayoutEditor } from '../useLayoutEditor';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import type { LocationBedCropsResult } from '../useLocationBedCrops';
import { useInteractionCancel } from './useInteractionCancel';
import { useLostElements } from './useLostElements';

export interface InteractionGuards {
  readonly isSaving: boolean;
  readonly cancelGesture: () => void;
  readonly cancelPendingPresses: () => void;
}

interface Identified {
  readonly id: string;
}

function idsOf(items: Iterable<Identified>): ReadonlySet<string> {
  return new Set([...items].map((item) => item.id));
}

function cropIdsOf(
  ...groups: readonly ReadonlyMap<string, readonly Identified[]>[]
): ReadonlySet<string> {
  return idsOf(groups.flatMap((byBed) => [...byBed.values()].flat()));
}

export function useInteractionGuards(
  layout: LocationLayoutResponse,
  editor: LayoutEditor,
  { cropsByBed, unplacedByBed, isLoading }: LocationBedCropsResult,
  placement: ReturnType<typeof useLayoutPlantPlacement>,
  onBedLost: (bedId: string) => void
): InteractionGuards {
  const { interaction, effectiveUnplacedByBed, cancelCropPress } = placement;
  const { cancelBedPress, endBedDrag, greenhouse } = editor;

  const present = useMemo(
    () => ({
      bedIds: idsOf([...layout.placedBeds, ...layout.unplacedBeds]),
      greenhouseIds: idsOf(layout.greenhouses),
      cropIds: cropIdsOf(cropsByBed, unplacedByBed)
    }),
    [layout, cropsByBed, unplacedByBed]
  );
  const placeableCropIds = useMemo(
    () => cropIdsOf(effectiveUnplacedByBed),
    [effectiveUnplacedByBed]
  );

  const isSaving = editor.saving || placement.isSaving;
  useLostElements({
    interaction,
    isSettled: !isSaving && !isLoading,
    present,
    placeableCropIds,
    onBedLost
  });

  const cancelPendingPresses = useCallback(() => {
    cancelBedPress();
    cancelCropPress();
  }, [cancelBedPress, cancelCropPress]);

  const cancelGesture = useInteractionCancel({
    interaction,
    cancelPendingPresses,
    endBedDrag,
    endGreenhouseDrag: greenhouse.endDrag
  });

  return { isSaving, cancelGesture, cancelPendingPresses };
}
