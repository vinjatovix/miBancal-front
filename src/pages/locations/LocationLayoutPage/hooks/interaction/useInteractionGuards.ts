import { useMemo } from 'react';

import type { LocationLayoutResponse } from '../../../../../types/Location/LocationLayout';
import type { LayoutEditor } from '../useLayoutEditor';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import type { LocationBedCropsResult } from '../useLocationBedCrops';
import { bedIdByCropOf } from './oneBedSelection';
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

export function useInteractionGuards(
  layout: LocationLayoutResponse,
  editor: LayoutEditor,
  { isLoading }: Pick<LocationBedCropsResult, 'isLoading'>,
  placement: ReturnType<typeof useLayoutPlantPlacement>,
  onBedLost: (bedId: string) => void
): InteractionGuards {
  const { interaction, effectiveCropsByBed, effectiveUnplacedByBed } =
    placement;
  const { cancelBedPress, endBedDrag, endBedTurn, greenhouse } = editor;

  const bedIdByCrop = useMemo(
    () => bedIdByCropOf(effectiveCropsByBed, effectiveUnplacedByBed),
    [effectiveCropsByBed, effectiveUnplacedByBed]
  );
  const present = useMemo(
    () => ({
      bedIds: idsOf([...layout.placedBeds, ...layout.unplacedBeds]),
      greenhouseIds: idsOf(layout.greenhouses),
      bedIdByCrop
    }),
    [layout, bedIdByCrop]
  );

  const isLocked = isPlanLocked(interaction.state);
  const isSettled = !isLocked && !isLoading;
  useLostElements({ interaction, isSettled, present, onBedLost });
  useUnplacedMarks({
    interaction,
    isSettled,
    unplacedByBed: effectiveUnplacedByBed,
    bedIdByCrop
  });

  const cancelGesture = useInteractionCancel({
    interaction,
    cancelPendingPresses: cancelBedPress,
    endBedDrag,
    endGreenhouseDrag: greenhouse.endDrag,
    endBedTurn
  });

  return { isLocked, cancelGesture, cancelPendingPresses: cancelBedPress };
}
