import { useCallback } from 'react';
import type React from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { globalToBedLocal } from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { expandToHoles } from '../../../../shared/utils/sowingHole/holeSelection';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { GroupBoundingBox } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  SOWING_GESTURES,
  type GroupDragGesture,
  type MarqueeGesture,
  type SowingGesture
} from './interaction/gestureTypes';
import { sowingGestureOf } from './interaction/interactionView';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import {
  commitGroupDrag,
  computeDragDisplacement,
  computeMarqueeSelectedIds,
  evaluatePointerDownTarget,
  PRESS_TARGETS
} from './layoutSelectionActions';
import type { CropMoveInput } from './useLayoutPlantingHistory';

export interface UseMarqueeDragAndBoxParams {
  readonly interaction: LayoutInteraction;
  readonly isEnabled: boolean;
  readonly beds: readonly ResolvedBed[];
  readonly bedsById: ReadonlyMap<string, ResolvedBed>;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly activeBedId: string | null;
  readonly baseBoundingBox: GroupBoundingBox | null;
  readonly selectionBed: ResolvedBed | null;
  readonly selectedCropIds: ReadonlySet<string>;
  readonly setSelectedCropIds: React.Dispatch<
    React.SetStateAction<ReadonlySet<string>>
  >;
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly moveHole?: (moves: readonly CropMoveInput[]) => void;
  readonly onAnnounceError: (message: string) => void;
  readonly onClearSelection: () => void;
}

const NO_DISPLACEMENT: Coordinates = { x: 0, y: 0 };

function marqueeOf(gesture: SowingGesture | null): MarqueeGesture | null {
  return gesture?.kind === SOWING_GESTURES.marquee ? gesture : null;
}

function groupDragOf(gesture: SowingGesture | null): GroupDragGesture | null {
  return gesture?.kind === SOWING_GESTURES.groupDrag ? gesture : null;
}

export function useMarqueeDragAndBox({
  interaction,
  isEnabled,
  beds,
  bedsById,
  cropsByBed,
  activeBedId,
  baseBoundingBox,
  selectionBed,
  selectedCropIds,
  setSelectedCropIds,
  moveCrops,
  moveHole,
  onAnnounceError,
  onClearSelection
}: UseMarqueeDragAndBoxParams) {
  const { state, getState, dispatch } = interaction;
  const gesture = sowingGestureOf(state);

  const resetDragAndMarquee = useCallback(() => {
    const current = sowingGestureOf(getState());
    if (!marqueeOf(current) && !groupDragOf(current)) return;
    dispatch({ type: INTERACTION_EVENTS.sowingGestureEnded });
  }, [getState, dispatch]);

  const startGroupDrag = useCallback(
    (bed: ResolvedBed, startLocal: Point, cropIds: ReadonlySet<string>) =>
      dispatch({
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture: {
          kind: SOWING_GESTURES.groupDrag,
          bedId: bed.id,
          startLocal,
          cropIds,
          displacement: NO_DISPLACEMENT,
          previousSelection: selectedCropIds
        }
      }),
    [dispatch, selectedCropIds]
  );

  const startPressedDrag = useCallback(
    (global: Point, cropId: string): boolean => {
      if (selectedCropIds.has(cropId)) return false;
      const bed = beds.find((candidate) =>
        cropsByBed.get(candidate.id)?.some((crop) => crop.id === cropId)
      );
      if (!bed) return false;
      const crops = cropsByBed.get(bed.id) ?? [];
      startGroupDrag(
        bed,
        globalToBedLocal(bed, global),
        expandToHoles([cropId], crops, bedsById)
      );
      return true;
    },
    [beds, bedsById, cropsByBed, selectedCropIds, startGroupDrag]
  );

  const startMarquee = useCallback(
    (bed: ResolvedBed, start: Point, shiftKey: boolean) => {
      dispatch({
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture: {
          kind: SOWING_GESTURES.marquee,
          bedId: bed.id,
          start,
          current: start,
          previousSelection: selectedCropIds
        }
      });
      if (!shiftKey) setSelectedCropIds(new Set());
    },
    [dispatch, selectedCropIds, setSelectedCropIds]
  );

  const handlePointerDown = useCallback(
    (global: Point, shiftKey = false, pressedCropId: string | null = null) => {
      const pressesCrop = isEnabled && !shiftKey && pressedCropId !== null;
      if (pressesCrop && startPressedDrag(global, pressedCropId)) return;
      const target = evaluatePointerDownTarget({
        isEnabled,
        shiftKey,
        baseBoundingBox,
        selectionBed,
        beds,
        activeBedId,
        global
      });
      if (!target) return;
      switch (target.kind) {
        case PRESS_TARGETS.drag:
          startGroupDrag(target.bed, target.local, selectedCropIds);
          return;
        case PRESS_TARGETS.marquee:
          startMarquee(target.bed, target.local, shiftKey);
          return;
        case PRESS_TARGETS.clear:
          onClearSelection();
      }
    },
    [
      isEnabled,
      baseBoundingBox,
      selectionBed,
      beds,
      activeBedId,
      selectedCropIds,
      onClearSelection,
      startPressedDrag,
      startGroupDrag,
      startMarquee
    ]
  );

  const moveMarquee = useCallback(
    (bed: ResolvedBed, start: Point, current: Point, shiftKey: boolean) => {
      dispatch({
        type: INTERACTION_EVENTS.sowingGestureMoved,
        kind: SOWING_GESTURES.marquee,
        current
      });
      setSelectedCropIds((prevSelectedIds) =>
        computeMarqueeSelectedIds({
          startPoint: start,
          currentPoint: current,
          marqueeBed: bed,
          cropsByBed,
          bedsById,
          prevSelectedIds,
          shiftKey
        })
      );
    },
    [dispatch, cropsByBed, bedsById, setSelectedCropIds]
  );

  const handlePointerMove = useCallback(
    (global: Point, shiftKey = false) => {
      const current = sowingGestureOf(getState());
      const bed = current ? bedsById.get(current.bedId) : undefined;
      if (!bed) return;
      const groupDrag = groupDragOf(current);
      if (groupDrag) {
        dispatch({
          type: INTERACTION_EVENTS.sowingGestureMoved,
          kind: SOWING_GESTURES.groupDrag,
          displacement: computeDragDisplacement(
            bed,
            groupDrag.startLocal,
            global
          )
        });
      }
      const marquee = marqueeOf(current);
      if (marquee) {
        moveMarquee(
          bed,
          marquee.start,
          globalToBedLocal(bed, global),
          shiftKey
        );
      }
    },
    [getState, dispatch, bedsById, moveMarquee]
  );

  const handlePointerUp = useCallback(() => {
    const drag = groupDragOf(sowingGestureOf(getState()));
    resetDragAndMarquee();
    const bed = drag ? bedsById.get(drag.bedId) : undefined;
    if (!drag || !bed) return;
    const { cropIds, displacement } = drag;
    if (displacement.x || displacement.y) setSelectedCropIds(cropIds);
    commitGroupDrag({
      bed,
      displacement,
      cropsByBed,
      selectedCropIds: cropIds,
      moveCrops,
      moveHole,
      onAnnounceError
    });
  }, [
    getState,
    resetDragAndMarquee,
    bedsById,
    cropsByBed,
    moveCrops,
    moveHole,
    onAnnounceError,
    setSelectedCropIds
  ]);

  return {
    marquee: marqueeOf(gesture),
    groupDrag: groupDragOf(gesture),
    resetDragAndMarquee,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp
  };
}
