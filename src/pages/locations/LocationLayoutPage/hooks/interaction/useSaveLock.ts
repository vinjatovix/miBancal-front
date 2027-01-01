import { useMemo } from 'react';

import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import { SAVE_PHASES, type SavePhase } from './savePhases';
import type { LayoutInteraction } from './useLayoutInteraction';

export interface SaveLock {
  readonly start: () => void;
  readonly moveTo: (phase: SavePhase) => void;
  readonly release: () => void;
  readonly releaseIfInterrupted: () => void;
}

const PHASE_AFTER_INTERRUPTION: Partial<Record<SavePhase, SavePhase>> = {
  [SAVE_PHASES.saving]: SAVE_PHASES.idle,
  [SAVE_PHASES.savedReloading]: SAVE_PHASES.savedAwaitingReload
};

export function useSaveLock({
  getState,
  dispatch
}: Pick<LayoutInteraction, 'getState' | 'dispatch'>): SaveLock {
  return useMemo(() => {
    const moveTo = (phase: SavePhase) =>
      dispatch({ type: INTERACTION_EVENTS.savePhaseChanged, phase });
    return {
      start: () => dispatch({ type: INTERACTION_EVENTS.savingStarted }),
      moveTo,
      release: () => moveTo(SAVE_PHASES.idle),
      releaseIfInterrupted: () => {
        const phase = PHASE_AFTER_INTERRUPTION[getState().saving];
        if (phase) moveTo(phase);
      }
    };
  }, [getState, dispatch]);
}
