import { useCallback } from 'react';

import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import { useInteractionCancel } from './useInteractionCancel';
import type { LayoutInteraction } from './useLayoutInteraction';
import type { ChooseSowingTool } from './useSowingTool';

export interface UseSowingTaskControlsParams {
  readonly interaction: LayoutInteraction;
  readonly chooseTool: ChooseSowingTool;
}

export function useSowingTaskControls({
  interaction,
  chooseTool
}: UseSowingTaskControlsParams) {
  const { dispatch } = interaction;
  const cancelGesture = useInteractionCancel({ interaction });

  const setToolMode = useCallback<ChooseSowingTool>(
    (tool, pattern) => {
      cancelGesture();
      chooseTool(tool, pattern);
    },
    [cancelGesture, chooseTool]
  );

  const endTasks = useCallback(() => {
    cancelGesture();
    dispatch({ type: INTERACTION_EVENTS.catalogDragEnded });
    dispatch({
      type: INTERACTION_EVENTS.transplantClosed,
      clearsSelection: true
    });
  }, [cancelGesture, dispatch]);

  return { setToolMode, endTasks };
}
