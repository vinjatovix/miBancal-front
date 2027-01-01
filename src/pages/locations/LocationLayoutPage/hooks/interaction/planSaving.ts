import { LAYOUT_MODES } from '../../../../../components/beds/layout/utils/layoutTypes';
import {
  SOWING_TASKS,
  type LayoutInteractionState,
  type SowingWork
} from './layoutInteractionTypes';
import { SAVE_PHASES, type SavePhase } from './savePhases';
import { gestureOf } from './sowingWork';

const LOCKED_PHASES: ReadonlySet<SavePhase> = new Set([
  SAVE_PHASES.saving,
  SAVE_PHASES.savedReloading,
  SAVE_PHASES.savedAwaitingReload
]);

export function isPlanLocked(
  state: Pick<LayoutInteractionState, 'saving'> | undefined
): boolean {
  return state !== undefined && LOCKED_PHASES.has(state.saving);
}

function isSowingAtRest(work: SowingWork): boolean {
  return (
    work.kind !== SOWING_TASKS.catalogDrag &&
    work.kind !== SOWING_TASKS.transplant &&
    gestureOf(work) === null
  );
}

function isAtRest({ activity }: LayoutInteractionState): boolean {
  switch (activity.mode) {
    case LAYOUT_MODES.read:
      return true;
    case LAYOUT_MODES.position:
      return activity.gesture === null;
    case LAYOUT_MODES.plants:
      return isSowingAtRest(activity.work);
  }
}

export function canStartSaving(state: LayoutInteractionState): boolean {
  return !isPlanLocked(state) && isAtRest(state);
}
