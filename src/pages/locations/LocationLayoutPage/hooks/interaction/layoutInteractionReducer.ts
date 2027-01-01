import {
  ITEM_KINDS,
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
  SOWING_TASKS,
  type LayoutInteractionEvent,
  type LayoutInteractionState,
  type LayoutPlanEvent
} from './layoutInteractionTypes';
import { reduceItem, withoutItemGesture } from './itemTransitions';
import { withoutLostElements } from './lostElements';
import { isPlanLocked } from './planSaving';
import { SAVE_PHASES, type SavePhase } from './savePhases';
import { reduceSowingGesture, withoutSowingGesture } from './sowingGestures';
import { reduceSowing, restingSowing } from './sowingTransitions';
import { toolOf } from './sowingWork';
import { reduceTask } from './taskTransitions';

export interface RestingStateOptions {
  readonly sowingTool?: PlantingToolMode;
  readonly brushPattern?: BrushPatternType;
}

export function sowingToolOf({
  activity
}: LayoutInteractionState): PlantingToolMode {
  return activity.mode === LAYOUT_MODES.plants
    ? toolOf(activity.work)
    : PLANTING_TOOLS.select;
}

function restingActivity(
  mode: LayoutMode,
  sowingTool: PlantingToolMode
): LayoutInteractionState['activity'] {
  switch (mode) {
    case LAYOUT_MODES.read:
      return { mode };
    case LAYOUT_MODES.position:
      return { mode, gesture: null };
    case LAYOUT_MODES.plants:
      return restingSowing(sowingTool);
  }
}

export function restingState(
  mode: LayoutMode,
  {
    sowingTool = PLANTING_TOOLS.select,
    brushPattern = BRUSH_PATTERNS.individual
  }: RestingStateOptions = {}
): LayoutInteractionState {
  return {
    item: { kind: ITEM_KINDS.none },
    brushPattern,
    activity: restingActivity(mode, sowingTool),
    saving: SAVE_PHASES.idle
  };
}

export const INITIAL_INTERACTION_STATE = restingState(LAYOUT_MODES.read);

export const RESTING_BRUSH_STATE = restingState(LAYOUT_MODES.plants, {
  sowingTool: PLANTING_TOOLS.brush
});

function isTransplanting({ activity }: LayoutInteractionState): boolean {
  return (
    activity.mode === LAYOUT_MODES.plants &&
    activity.work.kind === SOWING_TASKS.transplant
  );
}

function withMode(
  state: LayoutInteractionState,
  mode: LayoutMode
): LayoutInteractionState {
  if (state.activity.mode === mode || isTransplanting(state)) return state;
  return { ...state, activity: restingActivity(mode, PLANTING_TOOLS.select) };
}

function withSavePhase(
  state: LayoutInteractionState,
  saving: SavePhase
): LayoutInteractionState {
  return state.saving === saving ? state : { ...state, saving };
}

function reducePlan(
  state: LayoutInteractionState,
  event: LayoutPlanEvent
): LayoutInteractionState {
  switch (event.type) {
    case INTERACTION_EVENTS.modeChanged:
      return withMode(state, event.mode);
    case INTERACTION_EVENTS.gestureCancelled:
      return withoutSowingGesture(withoutItemGesture(state));
    case INTERACTION_EVENTS.elementsLost:
      return withoutLostElements(state, event);
    case INTERACTION_EVENTS.itemSelected:
    case INTERACTION_EVENTS.itemGestureStarted:
    case INTERACTION_EVENTS.itemGestureEnded:
      return reduceItem(state, event);
    case INTERACTION_EVENTS.selectToolChosen:
    case INTERACTION_EVENTS.brushSelected:
    case INTERACTION_EVENTS.patternChosen:
    case INTERACTION_EVENTS.plantChosen:
    case INTERACTION_EVENTS.plantReleased:
    case INTERACTION_EVENTS.cropsSelected:
    case INTERACTION_EVENTS.unplacedCropsMarked:
      return reduceSowing(state, event);
    case INTERACTION_EVENTS.sowingGestureStarted:
    case INTERACTION_EVENTS.sowingGestureMoved:
    case INTERACTION_EVENTS.sowingGestureEnded:
      return reduceSowingGesture(state, event);
    case INTERACTION_EVENTS.catalogDragStarted:
    case INTERACTION_EVENTS.catalogDragEnded:
    case INTERACTION_EVENTS.transplantStageChanged:
    case INTERACTION_EVENTS.transplantClosed:
      return reduceTask(state, event);
  }
}

export function reduceInteraction(
  state: LayoutInteractionState,
  event: LayoutInteractionEvent
): LayoutInteractionState {
  switch (event.type) {
    case INTERACTION_EVENTS.savingStarted:
      return withSavePhase(state, SAVE_PHASES.saving);
    case INTERACTION_EVENTS.savePhaseChanged:
      return withSavePhase(state, event.phase);
    default:
      return isPlanLocked(state) ? state : reducePlan(state, event);
  }
}
