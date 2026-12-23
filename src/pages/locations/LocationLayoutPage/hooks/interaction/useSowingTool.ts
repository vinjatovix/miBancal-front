import { useCallback } from 'react';

import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import { INTERACTION_EVENTS, type SowingEvent } from './layoutInteractionTypes';
import { sowingToolOf } from './layoutInteractionReducer';
import type { LayoutInteraction } from './useLayoutInteraction';

const TOOL_EVENTS: Readonly<Record<PlantingToolMode, SowingEvent>> = {
  [PLANTING_TOOLS.select]: { type: INTERACTION_EVENTS.selectToolChosen },
  [PLANTING_TOOLS.brush]: { type: INTERACTION_EVENTS.brushSelected },
  [PLANTING_TOOLS.plantSingle]: { type: INTERACTION_EVENTS.plantSingleChosen }
};

export function useSowingTool({ state, dispatch }: LayoutInteraction) {
  const setToolMode = useCallback(
    (tool: PlantingToolMode) => dispatch(TOOL_EVENTS[tool]),
    [dispatch]
  );
  return { toolMode: sowingToolOf(state), setToolMode };
}
