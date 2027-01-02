import { useCallback, useEffect, useRef } from 'react';

import {
  ITEM_KINDS,
  type DraftPlacement,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import {
  POINTER_KINDS,
  pointerKind,
  type PointerKind
} from '../../../../components/beds/layout/utils/pointerThreshold';
import {
  GRID_SPACING_CM,
  snappedPosition,
  snapThresholdFor
} from '../../../../components/beds/layout/utils/snapConfig';
import type { BedPosition } from '../../../../types/Location/LocationLayout';
import { ITEM_GESTURES } from './interaction/gestureTypes';
import { itemDragOf } from './interaction/interactionView';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import { isPlanLocked } from './interaction/planSaving';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { usePlanLock } from './interaction/usePlanLock';
import { samePlacement } from './placementEquality';
import {
  EDIT_ACTIONS,
  KEY_RUNS,
  type EditAction
} from './useLayoutEditHistory';

const BED_LONG_PRESS_MS = 300;

export interface UseBedDragParams {
  readonly interaction: LayoutInteraction;
  readonly placedBeds: readonly ResolvedBed[];
  readonly gridSnapEnabled: boolean;
  readonly neighborSnapEnabled: boolean;
  readonly currentPlacement: (id: string) => DraftPlacement;
  readonly placeBed: (id: string, placement: DraftPlacement) => void;
  readonly pushHistory: (action: EditAction) => void;
}

export function useBedDrag({
  interaction,
  placedBeds,
  gridSnapEnabled,
  neighborSnapEnabled,
  currentPlacement,
  placeBed,
  pushHistory
}: UseBedDragParams) {
  const { state, getState, dispatch } = interaction;
  const isLocked = usePlanLock(interaction);
  const isLockShown = isPlanLocked(state);
  const rawPositions = useRef<Map<string, BedPosition>>(new Map());
  const pointerRef = useRef<PointerKind>(POINTER_KINDS.mouse);
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetDragPositions = useCallback(() => {
    rawPositions.current.clear();
  }, []);

  const cancelBedPress = useCallback(() => {
    if (longPressRef.current === null) return;
    clearTimeout(longPressRef.current);
    longPressRef.current = null;
  }, []);

  useEffect(() => cancelBedPress, [cancelBedPress]);

  useEffect(() => {
    if (isLockShown) cancelBedPress();
  }, [isLockShown, cancelBedPress]);

  const shiftBed = useCallback(
    (bedId: string, dx: number, dy: number) => {
      if (isLocked()) return null;
      const bed = placedBeds.find((item) => item.id === bedId);
      if (!bed) return null;
      const rawBase = rawPositions.current.get(bedId) ?? bed.position;
      const rawNext = { x: rawBase.x + dx, y: rawBase.y + dy };
      rawPositions.current.set(bedId, rawNext);
      const neighbors = placedBeds.filter((item) => item.id !== bedId);
      const position = snappedPosition(
        { ...bed, position: rawNext },
        neighbors,
        {
          enabled: neighborSnapEnabled,
          threshold: snapThresholdFor(pointerRef.current),
          gridSpacing: gridSnapEnabled ? GRID_SPACING_CM : undefined
        }
      );
      const { rotation } = bed;
      placeBed(bedId, { position, rotation });
      return {
        from: { position: bed.position, rotation },
        to: { position, rotation }
      };
    },
    [isLocked, placedBeds, neighborSnapEnabled, gridSnapEnabled, placeBed]
  );

  const moveBed = useCallback(
    (bedId: string, dx: number, dy: number) => {
      const shift = shiftBed(bedId, dx, dy);
      if (!shift || samePlacement(shift.from, shift.to)) return;
      pushHistory({
        type: EDIT_ACTIONS.moveBed,
        bedId,
        ...shift,
        keyRun: KEY_RUNS.move
      });
    },
    [shiftBed, pushHistory]
  );

  const beginBedDrag = useCallback(
    (bedId: string, pointerType: string = POINTER_KINDS.mouse) => {
      if (isLocked()) return;
      resetDragPositions();
      cancelBedPress();
      const from = [{ id: bedId, placement: currentPlacement(bedId) }];
      const startDrag = () =>
        dispatch({
          type: INTERACTION_EVENTS.itemGestureStarted,
          item: { kind: ITEM_KINDS.bed, id: bedId },
          gesture: { kind: ITEM_GESTURES.itemDrag, from }
        });
      pointerRef.current = pointerKind(pointerType);
      if (pointerRef.current === POINTER_KINDS.mouse) {
        startDrag();
        return;
      }
      longPressRef.current = setTimeout(() => {
        longPressRef.current = null;
        startDrag();
      }, BED_LONG_PRESS_MS);
    },
    [isLocked, resetDragPositions, cancelBedPress, currentPlacement, dispatch]
  );

  const moveBedDrag = useCallback(
    (dx: number, dy: number) => {
      const drag = itemDragOf(getState(), ITEM_KINDS.bed);
      if (drag) shiftBed(drag.id, dx, dy);
    },
    [getState, shiftBed]
  );

  const endBedDrag = useCallback(() => {
    cancelBedPress();
    const drag = itemDragOf(getState(), ITEM_KINDS.bed);
    if (!drag) return;
    dispatch({ type: INTERACTION_EVENTS.itemGestureEnded });
    const from = drag.from[0].placement;
    const to = currentPlacement(drag.id);
    if (samePlacement(from, to)) return;
    pushHistory({ type: EDIT_ACTIONS.moveBed, bedId: drag.id, from, to });
  }, [cancelBedPress, getState, dispatch, currentPlacement, pushHistory]);

  return {
    resetDragPositions,
    cancelBedPress,
    moveBed,
    beginBedDrag,
    moveBedDrag,
    endBedDrag,
    draggingBedId: itemDragOf(state, ITEM_KINDS.bed)?.id ?? null
  };
}
