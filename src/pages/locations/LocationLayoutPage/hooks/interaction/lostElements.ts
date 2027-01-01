import { LAYOUT_MODES } from '../../../../../components/beds/layout/utils/layoutTypes';
import { withoutLostItem } from './itemTransitions';
import type {
  LayoutInteractionState,
  LostElements,
  PlantsActivity
} from './layoutInteractionTypes';
import { withoutLostGesture } from './sowingGestures';
import { withoutIds } from './sowingWork';
import { withoutLostTask } from './taskTransitions';

export interface PresentElements {
  readonly bedIds: ReadonlySet<string>;
  readonly greenhouseIds: ReadonlySet<string>;
  readonly bedIdByCrop: ReadonlyMap<string, string>;
}

function cropsOutOfTheirBed(
  before: PresentElements,
  after: PresentElements
): ReadonlySet<string> {
  return new Set(
    [...before.bedIdByCrop]
      .filter(([cropId, bedId]) => after.bedIdByCrop.get(cropId) !== bedId)
      .map(([cropId]) => cropId)
  );
}

export function lostBetween(
  before: PresentElements,
  after: PresentElements
): LostElements | null {
  const lost = {
    bedIds: withoutIds(before.bedIds, after.bedIds),
    greenhouseIds: withoutIds(before.greenhouseIds, after.greenhouseIds),
    cropIds: cropsOutOfTheirBed(before, after)
  };
  const hasLost = Object.values(lost).some((ids) => ids.size > 0);
  return hasLost ? lost : null;
}

function withoutLostSowing(
  activity: PlantsActivity,
  lost: LostElements
): PlantsActivity {
  const next = withoutLostTask(withoutLostGesture(activity, lost), lost);
  const selectedCropIds = withoutIds(next.selectedCropIds, lost.cropIds);
  return selectedCropIds === next.selectedCropIds
    ? next
    : { ...next, selectedCropIds };
}

export function withoutLostElements(
  state: LayoutInteractionState,
  lost: LostElements
): LayoutInteractionState {
  const next = withoutLostItem(state, lost);
  if (next.activity.mode !== LAYOUT_MODES.plants) return next;
  const activity = withoutLostSowing(next.activity, lost);
  return activity === next.activity ? next : { ...next, activity };
}
