import { useCallback } from 'react';

import {
  PLANTING_TOOLS,
  type BrushPatternType,
  type PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import { INTERACTION_EVENTS, type SowingEvent } from './layoutInteractionTypes';
import { sowingToolOf } from './layoutInteractionReducer';
import type { LayoutInteraction } from './useLayoutInteraction';

export type ChooseSowingTool = (
  tool: PlantingToolMode,
  pattern?: BrushPatternType
) => void;

function toolEvent(
  tool: PlantingToolMode,
  pattern: BrushPatternType | undefined
): SowingEvent {
  return tool === PLANTING_TOOLS.select
    ? { type: INTERACTION_EVENTS.selectToolChosen }
    : { type: INTERACTION_EVENTS.brushSelected, pattern };
}

export function useSowingTool({ state, dispatch }: LayoutInteraction) {
  const setToolMode = useCallback<ChooseSowingTool>(
    (tool, pattern) => dispatch(toolEvent(tool, pattern)),
    [dispatch]
  );
  return { toolMode: sowingToolOf(state), setToolMode };
}
