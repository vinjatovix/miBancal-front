import { LAYOUT_MODES } from '../../../../../components/beds/layout/utils/layoutTypes';
import type { PlantListItem } from '../../../../../types/Plants/Plant';
import { TRANSPLANT_PHASES, withoutDestination } from '../transplantSession';
import {
  INTERACTION_EVENTS,
  SOWING_TASKS,
  type LayoutInteractionState,
  type LostElements,
  type PlantsActivity,
  type SowingWork,
  type TaskEvent,
  type TransplantStage
} from './layoutInteractionTypes';
import {
  isToolWork,
  NO_SELECTED_CROPS,
  plantOf,
  restingWork,
  toolOf
} from './sowingWork';

function catalogDragStarted(
  work: SowingWork,
  dragged: PlantListItem
): SowingWork {
  return work.kind === SOWING_TASKS.transplant
    ? work
    : {
        kind: SOWING_TASKS.catalogDrag,
        dragged,
        tool: toolOf(work),
        plant: plantOf(work)
      };
}

function placeOneStarted(
  work: SowingWork,
  bedId: string,
  cropId: string
): SowingWork {
  if (work.kind === SOWING_TASKS.transplant) return work;
  if (work.kind === SOWING_TASKS.placeOne && work.cropId === cropId) {
    return work;
  }
  return { kind: SOWING_TASKS.placeOne, tool: toolOf(work), bedId, cropId };
}

function endedTask(
  work: SowingWork,
  task: typeof SOWING_TASKS.catalogDrag | typeof SOWING_TASKS.placeOne
): SowingWork {
  return work.kind === task ? restingWork(toolOf(work), plantOf(work)) : work;
}

function canStartTransplant(
  { work, selectedCropIds }: PlantsActivity,
  stage: TransplantStage
): boolean {
  return (
    isToolWork(work) &&
    selectedCropIds.size > 0 &&
    stage.phase === TRANSPLANT_PHASES.choosing
  );
}

function withStage(
  activity: PlantsActivity,
  stage: TransplantStage
): SowingWork {
  const { work } = activity;
  if (work.kind === SOWING_TASKS.transplant) return { ...work, stage };
  return canStartTransplant(activity, stage)
    ? { kind: SOWING_TASKS.transplant, plant: plantOf(work), stage }
    : work;
}

function withoutTransplant(
  activity: PlantsActivity,
  clearsSelection: boolean
): PlantsActivity {
  const { work, selectedCropIds } = activity;
  if (work.kind !== SOWING_TASKS.transplant) return activity;
  return {
    ...activity,
    selectedCropIds: clearsSelection ? NO_SELECTED_CROPS : selectedCropIds,
    work: restingWork(toolOf(work), work.plant)
  };
}

function withTaskWork(
  activity: PlantsActivity,
  work: SowingWork
): PlantsActivity {
  return work === activity.work ? activity : { ...activity, work };
}

function nextActivity(
  activity: PlantsActivity,
  event: TaskEvent
): PlantsActivity {
  const { work } = activity;
  switch (event.type) {
    case INTERACTION_EVENTS.catalogDragStarted:
      return withTaskWork(activity, catalogDragStarted(work, event.plant));
    case INTERACTION_EVENTS.catalogDragEnded:
      return withTaskWork(activity, endedTask(work, SOWING_TASKS.catalogDrag));
    case INTERACTION_EVENTS.placeOneStarted:
      return withTaskWork(
        activity,
        placeOneStarted(work, event.bedId, event.cropId)
      );
    case INTERACTION_EVENTS.placementEnded:
      return withTaskWork(activity, endedTask(work, SOWING_TASKS.placeOne));
    case INTERACTION_EVENTS.transplantStageChanged:
      return withTaskWork(activity, withStage(activity, event.stage));
    case INTERACTION_EVENTS.transplantClosed:
      return withoutTransplant(activity, event.clearsSelection);
  }
}

export function reduceTask(
  state: LayoutInteractionState,
  event: TaskEvent
): LayoutInteractionState {
  if (state.activity.mode !== LAYOUT_MODES.plants) return state;
  const activity = nextActivity(state.activity, event);
  return activity === state.activity ? state : { ...state, activity };
}

function withoutLostDestination(
  stage: TransplantStage,
  bedIds: ReadonlySet<string>
): TransplantStage {
  switch (stage.phase) {
    case TRANSPLANT_PHASES.submitting:
    case TRANSPLANT_PHASES.done:
      return stage;
    case TRANSPLANT_PHASES.choosing:
    case TRANSPLANT_PHASES.placing: {
      const { session } = stage;
      return session.destination && bedIds.has(session.destination.id)
        ? {
            phase: TRANSPLANT_PHASES.choosing,
            session: withoutDestination(session)
          }
        : stage;
    }
  }
}

export function withoutLostTask(
  activity: PlantsActivity,
  { bedIds, cropIds }: LostElements
): PlantsActivity {
  const { work } = activity;
  if (work.kind === SOWING_TASKS.placeOne) {
    const isLost = bedIds.has(work.bedId) || cropIds.has(work.cropId);
    return isLost
      ? withTaskWork(activity, endedTask(work, SOWING_TASKS.placeOne))
      : activity;
  }
  if (work.kind !== SOWING_TASKS.transplant) return activity;
  const stage = withoutLostDestination(work.stage, bedIds);
  return stage === work.stage
    ? activity
    : { ...activity, work: { ...work, stage } };
}
