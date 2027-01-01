import { useMemo } from 'react';

import type { LocationLayoutResponse } from '../../../../../types/Location/LocationLayout';
import type { LayoutEditor } from '../useLayoutEditor';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import type { LocationBedCropsResult } from '../useLocationBedCrops';
import { isPlanLocked } from './planSaving';
import { useInteractionCancel } from './useInteractionCancel';
import { useLostElements } from './useLostElements';
import { useUnplacedMarks } from './useUnplacedMarks';

export interface InteractionGuards {
  readonly isLocked: boolean;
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
  { isLoading }: Pick<LocationBedCropsResult, 'isLoading'>,
  placement: ReturnType<typeof useLayoutPlantPlacement>,
  onBedLost: (bedId: string) => void
): InteractionGuards {
  const { interaction, effectiveCropsByBed, effectiveUnplacedByBed } =
    placement;
  const { cancelBedPress, endBedDrag, greenhouse } = editor;

  const present = useMemo(
    () => ({
      bedIds: idsOf([...layout.placedBeds, ...layout.unplacedBeds]),
      greenhouseIds: idsOf(layout.greenhouses),
      cropIds: cropIdsOf(effectiveCropsByBed, effectiveUnplacedByBed)
    }),
    [layout, effectiveCropsByBed, effectiveUnplacedByBed]
  );

  const isLocked = isPlanLocked(interaction.state);
  const isSettled = !isLocked && !isLoading;
  useLostElements({ interaction, isSettled, present, onBedLost });
  useUnplacedMarks({
    interaction,
    isSettled,
    unplacedByBed: effectiveUnplacedByBed
  });

  const cancelGesture = useInteractionCancel({
    interaction,
    cancelPendingPresses: cancelBedPress,
    endBedDrag,
    endGreenhouseDrag: greenhouse.endDrag
  });

  return { isLocked, cancelGesture, cancelPendingPresses: cancelBedPress };
}
