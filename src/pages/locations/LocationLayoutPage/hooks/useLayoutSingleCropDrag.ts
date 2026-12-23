import { useCallback, useEffect, useRef } from 'react';

import { t } from '../../../../i18n/core/t';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  globalToBedLocal,
  isLocalPointInsideBed
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import {
  POINTER_KINDS,
  pointerKind
} from '../../../../components/beds/layout/utils/pointerThreshold';
import { groupsByHole } from '../../../../shared/utils/sowingHole/holeSelection';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { planHoleMove } from './holeGroupMove';
import {
  SOWING_GESTURES,
  type CropDragGesture
} from './interaction/gestureTypes';
import {
  selectedCropIdsOf,
  sowingGestureOf
} from './interaction/interactionView';
import { RESTING_BRUSH_STATE } from './interaction/layoutInteractionReducer';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionState
} from './interaction/layoutInteractionTypes';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import {
  collisionAnnouncementKey,
  type StoredPlacementEvaluation
} from './layoutPlantingOperations';
import type { LayoutPlacementPreview } from './useLayoutPalettePlacement';
import type { CropMoveInput } from './useLayoutPlantingHistory';

export interface UseLayoutSingleCropDragParams {
  readonly bedsById: ReadonlyMap<string, ResolvedBed>;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly evaluateStored: (
    bed: ResolvedBed,
    stored: Coordinates,
    vitalRadius: number,
    ignoreCropId?: string
  ) => StoredPlacementEvaluation;
  readonly moveCrop: (id: string, position: Coordinates) => void;
  readonly moveHole?: (moves: readonly CropMoveInput[]) => void;
  readonly setPreview: (preview: LayoutPlacementPreview | null) => void;
  readonly onSelectSingleCrop: (cropId: string) => void;
  readonly onAnnounceError: (message: string) => void;
  readonly longPressMs?: number;
  readonly interaction?: LayoutInteraction;
}

const DEFAULT_LONG_PRESS_MS = 300;

function cropDragOf(state: LayoutInteractionState): CropDragGesture | null {
  const gesture = sowingGestureOf(state);
  return gesture?.kind === SOWING_GESTURES.cropDrag ? gesture : null;
}

function draggedPosition(
  bed: ResolvedBed,
  crop: CropPlacementItem,
  global: Point,
  start: Point | null
): Coordinates {
  const local = globalToBedLocal(bed, global);
  if (!start) return local;
  const origin = globalToBedLocal(bed, start);
  return {
    x: crop.position.x + (local.x - origin.x),
    y: crop.position.y + (local.y - origin.y)
  };
}

export function useLayoutSingleCropDrag({
  bedsById,
  cropsByBed,
  evaluateStored,
  moveCrop,
  moveHole,
  setPreview,
  onSelectSingleCrop,
  onAnnounceError,
  longPressMs = DEFAULT_LONG_PRESS_MS,
  interaction
}: UseLayoutSingleCropDragParams) {
  const { state, getState, dispatch } = useSharedInteraction(
    interaction,
    RESTING_BRUSH_STATE
  );
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const beginCropDrag = useCallback(
    (
      cropId: string,
      bedId: string,
      pointerType: string = POINTER_KINDS.mouse,
      start: Point | null = null
    ) => {
      const previousSelection = selectedCropIdsOf(getState());
      const startDrag = () =>
        dispatch({
          type: INTERACTION_EVENTS.sowingGestureStarted,
          gesture: {
            kind: SOWING_GESTURES.cropDrag,
            cropId,
            bedId,
            start,
            previousSelection
          }
        });
      clearLongPress();
      if (pointerKind(pointerType) === POINTER_KINDS.mouse) {
        startDrag();
      } else {
        longPressTimerRef.current = setTimeout(() => {
          longPressTimerRef.current = null;
          startDrag();
        }, longPressMs);
      }
      onSelectSingleCrop(cropId);
    },
    [getState, dispatch, onSelectSingleCrop, clearLongPress, longPressMs]
  );

  const moveCropDrag = useCallback(
    (global: Point) => {
      const drag = cropDragOf(getState());
      if (!drag) return;
      const bed = bedsById.get(drag.bedId);
      if (!bed) return;
      const crops = cropsByBed.get(bed.id) ?? [];
      const crop = crops.find((item) => item.id === drag.cropId);
      if (!crop) return;
      const local = draggedPosition(bed, crop, global, drag.start);
      const evaluation = evaluateStored(bed, local, crop.vitalRadius, crop.id);
      setPreview({
        bedId: bed.id,
        local,
        vitalRadius: crop.vitalRadius,
        commonName: crop.commonName,
        hasCollision: evaluation.hasCollision,
        isOutOfBounds: evaluation.isOutOfBounds
      });
    },
    [getState, bedsById, cropsByBed, evaluateStored, setPreview]
  );

  const endCropDrag = useCallback(
    (global: Point | null) => {
      const drag = cropDragOf(getState());
      clearLongPress();
      setPreview(null);
      if (!drag) return;
      dispatch({ type: INTERACTION_EVENTS.sowingGestureEnded });
      if (!global) return;
      const bed = bedsById.get(drag.bedId);
      if (!bed) return;
      const crops = cropsByBed.get(bed.id) ?? [];
      const crop = crops.find((item) => item.id === drag.cropId);
      if (!crop) return;
      const local = draggedPosition(bed, crop, global, drag.start);
      if (!isLocalPointInsideBed(bed, local)) return;
      if (local.x === crop.position.x && local.y === crop.position.y) return;

      if (groupsByHole(bed) && crop.holeId && moveHole) {
        const displacement = {
          x: local.x - crop.position.x,
          y: local.y - crop.position.y
        };
        const holeCrops = crops.filter((item) => item.holeId === crop.holeId);
        const holeIds = new Set(holeCrops.map((item) => item.id));
        const plan = planHoleMove(bed, crops, holeIds, displacement);
        if (!plan.isValid) {
          onAnnounceError(t('bed.placement.group_move_conflict'));
          return;
        }
        moveHole(plan.moves);
        return;
      }

      const evaluation = evaluateStored(bed, local, crop.vitalRadius, crop.id);
      if (evaluation.isOutOfBounds) {
        onAnnounceError(t('bed.placement.announce_out_of_bounds'));
        return;
      }
      if (evaluation.hasCollision) {
        onAnnounceError(t(collisionAnnouncementKey(evaluation)));
        return;
      }
      moveCrop(crop.id, local);
    },
    [
      getState,
      dispatch,
      bedsById,
      cropsByBed,
      evaluateStored,
      moveCrop,
      moveHole,
      setPreview,
      onAnnounceError,
      clearLongPress
    ]
  );

  const resetCropDrag = useCallback(() => {
    clearLongPress();
    setPreview(null);
    if (!cropDragOf(getState())) return;
    dispatch({ type: INTERACTION_EVENTS.sowingGestureEnded });
  }, [clearLongPress, setPreview, getState, dispatch]);

  useEffect(() => clearLongPress, [clearLongPress]);

  return {
    beginCropDrag,
    moveCropDrag,
    endCropDrag,
    resetCropDrag,
    draggingCropId: cropDragOf(state)?.cropId ?? null
  };
}
