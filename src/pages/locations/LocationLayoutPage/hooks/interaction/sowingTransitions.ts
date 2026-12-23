import {
  PLANTING_TOOLS,
  type BrushPatternType,
  type PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import { LAYOUT_MODES } from '../../../../../components/beds/layout/utils/layoutTypes';
import type { PlantListItem } from '../../../../../types/Plants/Plant';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionState,
  type PlantsActivity,
  type SowingEvent
} from './layoutInteractionTypes';

export const NO_SELECTED_CROPS: ReadonlySet<string> = new Set();

export function restingSowing(tool: PlantingToolMode): PlantsActivity {
  return {
    mode: LAYOUT_MODES.plants,
    selectedCropIds: NO_SELECTED_CROPS,
    work: { kind: tool, plant: null }
  };
}

function withPattern(
  state: LayoutInteractionState,
  brushPattern: BrushPatternType
): LayoutInteractionState {
  return state.brushPattern === brushPattern
    ? state
    : { ...state, brushPattern };
}

function withTool(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  tool: PlantingToolMode
): LayoutInteractionState {
  const { work } = activity;
  if (work.kind === tool) return state;
  return {
    ...state,
    activity: { ...activity, work: { kind: tool, plant: work.plant } }
  };
}

function withPlantToggled(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  chosen: PlantListItem
): LayoutInteractionState {
  const { work } = activity;
  const plant = work.plant?.id === chosen.id ? null : chosen;
  return {
    ...state,
    activity: {
      ...activity,
      selectedCropIds: NO_SELECTED_CROPS,
      work: { ...work, plant }
    }
  };
}

function withoutPlant(
  state: LayoutInteractionState,
  activity: PlantsActivity
): LayoutInteractionState {
  const { work } = activity;
  if (work.plant === null) return state;
  return {
    ...state,
    activity: { ...activity, work: { ...work, plant: null } }
  };
}

function withSelection(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  selectedCropIds: ReadonlySet<string>
): LayoutInteractionState {
  const staysEmpty =
    activity.selectedCropIds.size === 0 && selectedCropIds.size === 0;
  if (staysEmpty) return state;
  return { ...state, activity: { ...activity, selectedCropIds } };
}

export function reduceSowing(
  state: LayoutInteractionState,
  event: SowingEvent
): LayoutInteractionState {
  const { activity } = state;
  if (activity.mode !== LAYOUT_MODES.plants) return state;
  switch (event.type) {
    case INTERACTION_EVENTS.selectToolChosen:
      return withTool(state, activity, PLANTING_TOOLS.select);
    case INTERACTION_EVENTS.brushSelected:
      return withPattern(
        withTool(state, activity, PLANTING_TOOLS.brush),
        event.pattern ?? state.brushPattern
      );
    case INTERACTION_EVENTS.plantSingleChosen:
      return withTool(state, activity, PLANTING_TOOLS.plantSingle);
    case INTERACTION_EVENTS.patternChosen:
      return withPattern(state, event.pattern);
    case INTERACTION_EVENTS.plantChosen:
      return withPlantToggled(state, activity, event.plant);
    case INTERACTION_EVENTS.plantReleased:
      return withoutPlant(state, activity);
    case INTERACTION_EVENTS.cropsSelected:
      return withSelection(state, activity, event.ids);
  }
}
