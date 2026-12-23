import { useCallback } from 'react';

import { ITEM_GESTURES } from './gestureTypes';
import { itemGestureOf, sowingGestureOf } from './interactionView';
import { ITEM_KINDS } from '../../../../../components/beds/layout/utils/layoutTypes';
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
