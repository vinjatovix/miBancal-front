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
import { withinOneBed } from './oneBedSelection';
import {
  gestureOf,
  isToolWork,
  NO_SELECTED_CROPS,
  plantOf,
  restingBrush,
  restingWork
} from './sowingWork';

type CropsSelectedEvent = Extract<
  SowingEvent,
  { readonly type: typeof INTERACTION_EVENTS.cropsSelected }
>;

type UnplacedCropsMarkedEvent = Extract<
  SowingEvent,
  { readonly type: typeof INTERACTION_EVENTS.unplacedCropsMarked }
>;

export function restingSowing(tool: PlantingToolMode): PlantsActivity {
  return {
    mode: LAYOUT_MODES.plants,
    selectedCropIds: NO_SELECTED_CROPS,
    work: restingWork(tool)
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

function withSelectTool(
  state: LayoutInteractionState,
  activity: PlantsActivity
): LayoutInteractionState {
  const { work } = activity;
  if (!isToolWork(work)) return state;
  if (work.kind === PLANTING_TOOLS.select && work.gesture === null) {
    return state;
  }
  return withWork(state, activity, restingWork(PLANTING_TOOLS.select));
}

function withBrush(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  pattern: BrushPatternType = state.brushPattern
): LayoutInteractionState {
  const { work } = activity;
  if (!isToolWork(work)) return state;
  const isBrushAtRest =
    work.kind === PLANTING_TOOLS.brush && work.gesture === null;
  return withPattern(
    isBrushAtRest ? state : withWork(state, activity, restingBrush(work.plant)),
    pattern
  );
}

function withPlantToggled(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  chosen: PlantListItem
): LayoutInteractionState {
  const { work } = activity;
  if (work.kind === SOWING_TASKS.transplant) return state;
  const isReleased = plantOf(work)?.id === chosen.id;
  return withWork(
    state,
    { ...activity, selectedCropIds: NO_SELECTED_CROPS },
    isReleased ? restingWork(PLANTING_TOOLS.select) : restingBrush(chosen)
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
  return withWork(state, activity, restingWork(PLANTING_TOOLS.select));
}

function isBrushWithoutPlant(work: SowingWork): boolean {
  return (
    work.kind === PLANTING_TOOLS.brush &&
    work.plant === null &&
    work.gesture === null
  );
}

function withSelection(
  state: LayoutInteractionState,
  activity: PlantsActivity,
  { ids, bedIdByCrop }: CropsSelectedEvent
): LayoutInteractionState {
  const selectedCropIds = withinOneBed(
    activity.selectedCropIds,
    ids,
    bedIdByCrop
  );
  const staysEmpty =
    activity.selectedCropIds.size === 0 && selectedCropIds.size === 0;
  if (staysEmpty) return state;
  const losesItsMarks =
    selectedCropIds.size === 0 && isBrushWithoutPlant(activity.work);
  return withWork(
    state,
    { ...activity, selectedCropIds },
    losesItsMarks ? restingWork(PLANTING_TOOLS.select) : activity.work
  );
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
      work: restingBrush(null)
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
      return withSelectTool(state, activity);
    case INTERACTION_EVENTS.brushSelected:
      return withBrush(state, activity, event.pattern);
    case INTERACTION_EVENTS.patternChosen:
      return withPattern(state, event.pattern);
    case INTERACTION_EVENTS.plantChosen:
      return withPlantToggled(state, activity, event.plant);
    case INTERACTION_EVENTS.plantReleased:
      return withoutPlant(state, activity);
    case INTERACTION_EVENTS.cropsSelected:
      return withSelection(state, activity, event);
    case INTERACTION_EVENTS.unplacedCropsMarked:
      return withMarkedCrops(state, activity, event);
  }
}
