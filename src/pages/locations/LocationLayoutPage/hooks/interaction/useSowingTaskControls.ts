import { useCallback } from 'react';

import type { PlantingToolMode } from '../../../../../types/PlantInstance/brushSelectionTypes';
import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import { useInteractionCancel } from './useInteractionCancel';
import type { LayoutInteraction } from './useLayoutInteraction';

export interface UseSowingTaskControlsParams {
  readonly interaction: LayoutInteraction;
  readonly chooseTool: (tool: PlantingToolMode) => void;
  readonly cancelCropPress: () => void;
}

export function useSowingTaskControls({
  interaction,
  chooseTool,
  cancelCropPress
}: UseSowingTaskControlsParams) {
  const { dispatch } = interaction;
  const cancelGesture = useInteractionCancel({
    interaction,
    cancelPendingPresses: cancelCropPress
  });

  const setToolMode = useCallback(
    (tool: PlantingToolMode) => {
      cancelGesture();
      chooseTool(tool);
    },
    [cancelGesture, chooseTool]
  );

  const endTasks = useCallback(() => {
    cancelGesture();
    dispatch({ type: INTERACTION_EVENTS.catalogDragEnded });
    dispatch({ type: INTERACTION_EVENTS.placementEnded });
    dispatch({
      type: INTERACTION_EVENTS.transplantClosed,
      clearsSelection: true
    });
  }, [cancelGesture, dispatch]);

  return { setToolMode, endTasks };
}
