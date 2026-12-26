import { useCallback, useRef } from 'react';

import type { GroupDragGesture } from './interaction/gestureTypes';
import {
  selectedCropIdsOf,
  sowingGestureOf
} from './interaction/interactionView';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { groupDragOf, requestedSelection } from './marqueeGestureResult';

interface UseSelectionReleaseParams {
  readonly interaction: LayoutInteraction;
  readonly isSelectionHeld: boolean;
  readonly requestSelection: (ids: ReadonlySet<string>) => void;
  readonly endGesture: () => void;
}

export function useSelectionRelease({
  interaction: { getState, dispatch },
  isSelectionHeld,
  requestSelection,
  endGesture
}: UseSelectionReleaseParams) {
  const clearsOnRelease = useRef(false);

  const pressOutside = useCallback(() => {
    if (isSelectionHeld) clearsOnRelease.current = true;
    else requestSelection(new Set());
  }, [isSelectionHeld, requestSelection]);

  const releaseGesture = useCallback((): GroupDragGesture | null => {
    const state = getState();
    const released = sowingGestureOf(state);
    const requested = clearsOnRelease.current
      ? new Set<string>()
      : requestedSelection(released, selectedCropIdsOf(state));
    clearsOnRelease.current = false;
    if (isSelectionHeld)
      dispatch({ type: INTERACTION_EVENTS.gestureCancelled });
    else endGesture();
    if (requested) requestSelection(requested);
    return groupDragOf(released);
  }, [getState, dispatch, isSelectionHeld, requestSelection, endGesture]);

  return { pressOutside, releaseGesture };
}
