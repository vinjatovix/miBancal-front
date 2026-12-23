import { useCallback } from 'react';

import { ITEM_KINDS } from '../../../../../components/beds/layout/utils/layoutTypes';
import type { PlacementEntry } from '../useLayoutDraft';
import { ITEM_GESTURES, type ItemGesture } from './gestureTypes';
import {
  ESCAPE_STEPS,
  escapeStep,
  itemGestureOf,
  sowingGestureOf,
  transplantStageOf,
  type EscapeStep
} from './interactionView';
import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import type { LayoutInteraction } from './useLayoutInteraction';

export interface UseInteractionCancelParams {
  readonly interaction: LayoutInteraction;
  readonly cancelPendingPresses: () => void;
  readonly endBedDrag?: () => void;
  readonly endGreenhouseDrag?: () => void;
}

export function useInteractionCancel({
  interaction,
  cancelPendingPresses,
  endBedDrag,
  endGreenhouseDrag
}: UseInteractionCancelParams): () => void {
  const { getState, dispatch } = interaction;

  return useCallback(() => {
    cancelPendingPresses();
    const state = getState();
    if (sowingGestureOf(state)) {
      dispatch({ type: INTERACTION_EVENTS.gestureCancelled });
      return;
    }
    const itemGesture = itemGestureOf(state);
    if (!itemGesture) return;
    if (itemGesture.kind === ITEM_GESTURES.itemDrag) {
      if (state.item.kind === ITEM_KINDS.bed) endBedDrag?.();
      else endGreenhouseDrag?.();
      return;
    }
    dispatch({ type: INTERACTION_EVENTS.itemGestureEnded });
  }, [getState, dispatch, cancelPendingPresses, endBedDrag, endGreenhouseDrag]);
}

export interface UseInteractionEscapeParams {
  readonly interaction: LayoutInteraction;
  readonly isSaving: boolean;
  readonly cancelPendingPresses: () => void;
  readonly placeMany: (entries: readonly PlacementEntry[]) => void;
  readonly escapeTransplant: () => void;
  readonly endPlacement: () => void;
  readonly deselectItem: () => void;
}

function placementsBefore(gesture: ItemGesture): readonly PlacementEntry[] {
  return gesture.kind === ITEM_GESTURES.itemDrag
    ? gesture.from
    : [gesture.from];
}

export function useInteractionEscape({
  interaction,
  isSaving,
  cancelPendingPresses,
  placeMany,
  escapeTransplant,
  endPlacement,
  deselectItem
}: UseInteractionEscapeParams): () => void {
  const { getState, dispatch } = interaction;

  const undoGesture = () => {
    const state = getState();
    if (transplantStageOf(state)) {
      escapeTransplant();
      return;
    }
    const itemGesture = itemGestureOf(state);
    if (itemGesture) placeMany(placementsBefore(itemGesture));
    dispatch({ type: INTERACTION_EVENTS.gestureCancelled });
  };

  const run = (step: EscapeStep) => {
    switch (step) {
      case ESCAPE_STEPS.none:
        return;
      case ESCAPE_STEPS.cancelGesture:
        undoGesture();
        return;
      case ESCAPE_STEPS.cancelTransplant:
        escapeTransplant();
        return;
      case ESCAPE_STEPS.endPlacement:
        endPlacement();
        return;
      case ESCAPE_STEPS.clearSelection:
        dispatch({ type: INTERACTION_EVENTS.cropsSelected, ids: new Set() });
        return;
      case ESCAPE_STEPS.releasePlant:
        dispatch({ type: INTERACTION_EVENTS.plantReleased });
        return;
      case ESCAPE_STEPS.deselectItem:
        deselectItem();
        return;
    }
  };

  return () => {
    run(escapeStep(getState(), { isSaving }));
    cancelPendingPresses();
  };
}
