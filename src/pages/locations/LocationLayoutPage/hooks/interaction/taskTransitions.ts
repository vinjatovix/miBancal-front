import { LAYOUT_MODES } from '../../../../../components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../types/PlantInstance/brushSelectionTypes';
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
  atRest,
  isToolWork,
  NO_SELECTED_CROPS,
  restingWork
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
        resting: isToolWork(work) ? atRest(work) : work.resting
      };
}

function catalogDragEnded(work: SowingWork): SowingWork {
  return work.kind === SOWING_TASKS.catalogDrag ? work.resting : work;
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
    ? { kind: SOWING_TASKS.transplant, plant: null, stage }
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
    work: restingWork(PLANTING_TOOLS.select)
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
      return withTaskWork(activity, catalogDragEnded(work));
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
    case TRANSPLANT_PHASES.placing:
    case TRANSPLANT_PHASES.resolvingPending: {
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
  { bedIds }: LostElements
): PlantsActivity {
  const { work } = activity;
  if (work.kind !== SOWING_TASKS.transplant) return activity;
  const stage = withoutLostDestination(work.stage, bedIds);
  return stage === work.stage
    ? activity
    : { ...activity, work: { ...work, stage } };
}
