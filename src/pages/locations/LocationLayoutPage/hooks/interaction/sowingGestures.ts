import { LAYOUT_MODES } from '../../../../../components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { Coordinates } from '../../../../../types/PlantInstance/PlantInstance';
import {
  type SowingGesture,
  type UnplacedStrokeGesture,
  SOWING_GESTURES
} from './gestureTypes';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionState,
  type LostElements,
  type PlantsActivity,
  type SowingGestureEvent,
  type SowingGestureMovedEvent,
  type SowingGestureStartedEvent,
  type SowingWork,
  type ToolWork
} from './layoutInteractionTypes';
import { gestureOf, isToolWork, restingWork, withoutIds } from './sowingWork';
import { withWork } from './sowingTransitions';

function withUnplacedStroke(
  work: ToolWork,
  gesture: UnplacedStrokeGesture
): SowingWork {
  const isReady =
    work.kind === PLANTING_TOOLS.brush &&
    work.plant === null &&
    work.gesture === null;
  return isReady ? { kind: work.kind, plant: null, gesture } : work;
}

function startedWork(
  work: ToolWork,
  event: SowingGestureStartedEvent
): SowingWork {
  if ('plant' in event) {
    return work.kind === PLANTING_TOOLS.brush
      ? { kind: work.kind, plant: event.plant, gesture: event.gesture }
      : work;
  }
  const { gesture } = event;
  if (gesture.kind === SOWING_GESTURES.unplacedStroke) {
    return withUnplacedStroke(work, gesture);
  }
  return work.kind === PLANTING_TOOLS.select ? { ...work, gesture } : work;
}

function movedStroke(
  work: ToolWork,
  event: SowingGestureMovedEvent
): SowingWork {
  if (work.kind !== PLANTING_TOOLS.brush || work.plant === null) return work;
  const { plant, gesture } = work;
  return gesture?.kind === SOWING_GESTURES.stroke &&
    event.kind === SOWING_GESTURES.stroke
    ? {
        kind: work.kind,
        plant,
        gesture: { ...gesture, current: event.current }
      }
    : work;
}

function movedUnplacedStroke(work: ToolWork, current: Coordinates): SowingWork {
  if (work.gesture?.kind !== SOWING_GESTURES.unplacedStroke) return work;
  return {
    kind: PLANTING_TOOLS.brush,
    plant: null,
    gesture: { ...work.gesture, current }
  };
}

function movedSelection(
  work: ToolWork,
  event: SowingGestureMovedEvent
): SowingWork {
  if (work.kind !== PLANTING_TOOLS.select || !work.gesture) return work;
  const { gesture } = work;
  if (
    gesture.kind === SOWING_GESTURES.groupDrag &&
    event.kind === SOWING_GESTURES.groupDrag
  ) {
    return {
      ...work,
      gesture: { ...gesture, displacement: event.displacement }
    };
  }
  return gesture.kind === SOWING_GESTURES.marquee &&
    event.kind === SOWING_GESTURES.marquee
    ? { ...work, gesture: { ...gesture, current: event.current } }
    : work;
}

function movedWork(work: ToolWork, event: SowingGestureMovedEvent): SowingWork {
  switch (event.kind) {
    case SOWING_GESTURES.stroke:
      return movedStroke(work, event);
    case SOWING_GESTURES.unplacedStroke:
      return movedUnplacedStroke(work, event.current);
    case SOWING_GESTURES.marquee:
    case SOWING_GESTURES.groupDrag:
      return movedSelection(work, event);
  }
}

function endedWork(work: ToolWork): SowingWork {
  return gestureOf(work) === null ? work : restingWork(work.kind, work.plant);
}

function nextWork(work: ToolWork, event: SowingGestureEvent): SowingWork {
  switch (event.type) {
    case INTERACTION_EVENTS.sowingGestureStarted:
      return startedWork(work, event);
    case INTERACTION_EVENTS.sowingGestureMoved:
      return movedWork(work, event);
    case INTERACTION_EVENTS.sowingGestureEnded:
      return endedWork(work);
  }
}

export function reduceSowingGesture(
  state: LayoutInteractionState,
  event: SowingGestureEvent
): LayoutInteractionState {
  const { activity } = state;
  if (activity.mode !== LAYOUT_MODES.plants || !isToolWork(activity.work)) {
    return state;
  }
  const work = nextWork(activity.work, event);
  return work === activity.work ? state : withWork(state, activity, work);
}

function selectionBefore(
  gesture: SowingGesture,
  selectedCropIds: ReadonlySet<string>
): ReadonlySet<string> {
  return 'previousSelection' in gesture
    ? gesture.previousSelection
    : selectedCropIds;
}

function withoutGesture(
  activity: PlantsActivity,
  selectedCropIds: ReadonlySet<string>
): PlantsActivity {
  const { work } = activity;
  return {
    ...activity,
    selectedCropIds,
    work: isToolWork(work) ? restingWork(work.kind, work.plant) : work
  };
}

export function withoutSowingGesture(
  state: LayoutInteractionState
): LayoutInteractionState {
  const { activity } = state;
  if (activity.mode !== LAYOUT_MODES.plants) return state;
  const gesture = gestureOf(activity.work);
  if (!gesture) return state;
  const selection = selectionBefore(gesture, activity.selectedCropIds);
  return { ...state, activity: withoutGesture(activity, selection) };
}

function hasAny(
  ids: ReadonlySet<string>,
  lostIds: ReadonlySet<string>
): boolean {
  return withoutIds(ids, lostIds) !== ids;
}

function losesGesture(
  gesture: SowingGesture,
  { bedIds, cropIds }: LostElements
): boolean {
  if (bedIds.has(gesture.bedId)) return true;
  switch (gesture.kind) {
    case SOWING_GESTURES.stroke:
      return false;
    case SOWING_GESTURES.marquee:
      return hasAny(gesture.previousSelection, cropIds);
    case SOWING_GESTURES.groupDrag:
    case SOWING_GESTURES.unplacedStroke:
      return hasAny(gesture.cropIds, cropIds);
  }
}

function withoutLostPreviousCrops(
  { work }: PlantsActivity,
  cropIds: ReadonlySet<string>
): SowingWork {
  if (work.kind !== PLANTING_TOOLS.select || !work.gesture) return work;
  const { previousSelection } = work.gesture;
  if (!hasAny(previousSelection, cropIds)) return work;
  const kept = withoutIds(previousSelection, cropIds);
  return { ...work, gesture: { ...work.gesture, previousSelection: kept } };
}

export function withoutLostGesture(
  activity: PlantsActivity,
  lost: LostElements
): PlantsActivity {
  const gesture = gestureOf(activity.work);
  if (!gesture) return activity;
  if (!losesGesture(gesture, lost)) {
    const work = withoutLostPreviousCrops(activity, lost.cropIds);
    return work === activity.work ? activity : { ...activity, work };
  }
  const selection = selectionBefore(gesture, activity.selectedCropIds);
  return withoutGesture(activity, selection);
}
