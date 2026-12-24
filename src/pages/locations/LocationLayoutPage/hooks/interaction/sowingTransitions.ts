import {
  ITEM_KINDS,
  LAYOUT_MODES
} from '../../../../../components/beds/layout/utils/layoutTypes';
import {
  PLANTING_TOOLS,
  type BrushPatternType,
  type PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { PlantListItem } from '../../../../../types/Plants/Plant';
import {
  INTERACTION_EVENTS,
  SOWING_TASKS,
  type LayoutInteractionState,
  type PlantsActivity,
  type SowingEvent,
  type SowingWork
} from './layoutInteractionTypes';
import {
  gestureOf,
  isToolWork,
  NO_SELECTED_CROPS,
  plantOf,
  restingWork,
  toolOf
} from './sowingWork';

type UnplacedCropsMarkedEvent = Extract<
  SowingEvent,
  { readonly type: typeof INTERACTION_EVENTS.unplacedCropsMarked }
>;

export function restingSowing(tool: PlantingToolMode): PlantsActivity {
  return {
    mode: LAYOUT_MODES.plants,
    selectedCropIds: NO_SELECTED_CROPS,
    work: restingWork(tool, null)
  };
}

export function withWork(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  work: SowingWork
): LayoutInteractionState {
  return { ...state, activity: { ...activity, work } };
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
  if (!isToolWork(work)) return state;
  if (work.kind === tool && gestureOf(work) === null) return state;
  return withWork(state, activity, restingWork(tool, work.plant));
}

function withBrush(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  pattern: BrushPatternType = state.brushPattern
): LayoutInteractionState {
  if (!isToolWork(activity.work)) return state;
  return withPattern(withTool(state, activity, PLANTING_TOOLS.brush), pattern);
}

function withPlantToggled(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  chosen: PlantListItem
): LayoutInteractionState {
  const { work } = activity;
  if (work.kind === SOWING_TASKS.transplant) return state;
  const plant = plantOf(work)?.id === chosen.id ? null : chosen;
  return withWork(
    state,
    { ...activity, selectedCropIds: NO_SELECTED_CROPS },
    restingWork(toolOf(work), plant)
  );
}

function withoutPlant(
  state: LayoutInteractionState,
  activity: PlantsActivity
): LayoutInteractionState {
  const { work } = activity;
  if (work.kind === SOWING_TASKS.transplant || plantOf(work) === null) {
    return state;
  }
  return withWork(state, activity, restingWork(toolOf(work), null));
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

function withMarkedCrops(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  { bedId, cropIds, unplacedInBed }: UnplacedCropsMarkedEvent
): LayoutInteractionState {
  const { work, selectedCropIds } = activity;
  if (!isToolWork(work) || gestureOf(work)) return state;
  const markedCropIds = [...selectedCropIds].filter((id) =>
    unplacedInBed.has(id)
  );
  return {
    ...state,
    item: { kind: ITEM_KINDS.bed, id: bedId },
    activity: {
      ...activity,
      selectedCropIds: new Set([...markedCropIds, ...cropIds]),
      work: restingWork(PLANTING_TOOLS.brush, null)
    }
  };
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
      return withBrush(state, activity, event.pattern);
    case INTERACTION_EVENTS.patternChosen:
      return withPattern(state, event.pattern);
    case INTERACTION_EVENTS.plantChosen:
      return withPlantToggled(state, activity, event.plant);
    case INTERACTION_EVENTS.plantReleased:
      return withoutPlant(state, activity);
    case INTERACTION_EVENTS.cropsSelected:
      return withSelection(state, activity, event.ids);
    case INTERACTION_EVENTS.unplacedCropsMarked:
      return withMarkedCrops(state, activity, event);
  }
}
