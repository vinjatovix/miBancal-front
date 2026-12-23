import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../../components/beds/layout/utils/layoutTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS,
  type BrushPatternType,
  type PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import {
  INTERACTION_EVENTS,
  ITEM_KINDS,
  type ItemSelection,
  type LayoutInteractionEvent,
  type LayoutInteractionState
} from './layoutInteractionTypes';
import { reduceSowing, restingSowing } from './sowingTransitions';

export interface RestingStateOptions {
  readonly sowingTool?: PlantingToolMode;
  readonly brushPattern?: BrushPatternType;
}

export function sowingToolOf({
  activity
}: LayoutInteractionState): PlantingToolMode {
  return activity.mode === LAYOUT_MODES.plants
    ? activity.work.kind
    : activity.sowingTool;
}

function restingActivity(
  mode: LayoutMode,
  sowingTool: PlantingToolMode
): LayoutInteractionState['activity'] {
  return mode === LAYOUT_MODES.plants
    ? restingSowing(sowingTool)
    : { mode, sowingTool };
}

export function restingState(
  mode: LayoutMode,
  {
    sowingTool = PLANTING_TOOLS.brush,
    brushPattern = BRUSH_PATTERNS.individual
  }: RestingStateOptions = {}
): LayoutInteractionState {
  return {
    item: { kind: ITEM_KINDS.none },
    brushPattern,
    activity: restingActivity(mode, sowingTool)
  };
}

export const INITIAL_INTERACTION_STATE = restingState(LAYOUT_MODES.read);

export const RESTING_BRUSH_STATE = restingState(LAYOUT_MODES.plants);

function itemIdOf(item: ItemSelection): string | null {
  return item.kind === ITEM_KINDS.none ? null : item.id;
}

function withMode(
  state: LayoutInteractionState,
  mode: LayoutMode
): LayoutInteractionState {
  if (state.activity.mode === mode) return state;
  return { ...state, activity: restingActivity(mode, sowingToolOf(state)) };
}

function withItem(
  state: LayoutInteractionState,
  item: ItemSelection
): LayoutInteractionState {
  const isCurrent =
    state.item.kind === item.kind && itemIdOf(state.item) === itemIdOf(item);
  return isCurrent ? state : { ...state, item };
}

export function reduceInteraction(
  state: LayoutInteractionState,
  event: LayoutInteractionEvent
): LayoutInteractionState {
  switch (event.type) {
    case INTERACTION_EVENTS.modeChanged:
      return withMode(state, event.mode);
    case INTERACTION_EVENTS.itemSelected:
      return withItem(state, event.item);
    case INTERACTION_EVENTS.selectToolChosen:
    case INTERACTION_EVENTS.brushSelected:
    case INTERACTION_EVENTS.plantSingleChosen:
    case INTERACTION_EVENTS.patternChosen:
    case INTERACTION_EVENTS.plantChosen:
    case INTERACTION_EVENTS.plantReleased:
    case INTERACTION_EVENTS.cropsSelected:
      return reduceSowing(state, event);
  }
}
