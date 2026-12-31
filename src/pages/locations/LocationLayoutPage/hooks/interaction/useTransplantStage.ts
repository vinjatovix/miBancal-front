import { useCallback } from 'react';

import {
  TRANSPLANT_PHASES,
  type GestureTrack,
  type TransplantOriginPhase,
  type TransplantOutcome,
  type TransplantPhase,
  type TransplantSession
} from '../transplantSession';
import { transplantStageOf } from './interactionView';
import {
  INTERACTION_EVENTS,
  type TransplantStage
} from './layoutInteractionTypes';
import type { LayoutInteraction } from './useLayoutInteraction';

export type SessionChange = (current: TransplantSession) => TransplantSession;

export interface TransplantStageView {
  readonly phase: TransplantPhase;
  readonly session: TransplantSession | null;
  readonly outcome: TransplantOutcome | null;
  readonly submittingFrom: TransplantOriginPhase | null;
  readonly track: GestureTrack | null;
}

const NO_TRANSPLANT: TransplantStageView = {
  phase: TRANSPLANT_PHASES.idle,
  session: null,
  outcome: null,
  submittingFrom: null,
  track: null
};

function viewOf(stage: TransplantStage | null): TransplantStageView {
  if (!stage) return NO_TRANSPLANT;
  switch (stage.phase) {
    case TRANSPLANT_PHASES.choosing:
    case TRANSPLANT_PHASES.placing:
    case TRANSPLANT_PHASES.resolvingPending:
      return { ...NO_TRANSPLANT, ...stage };
    case TRANSPLANT_PHASES.submitting:
      return {
        ...NO_TRANSPLANT,
        phase: stage.phase,
        session: stage.session,
        submittingFrom: stage.from
      };
    case TRANSPLANT_PHASES.done:
      return { ...NO_TRANSPLANT, ...stage };
  }
}

export function useTransplantStage({
  state,
  getState,
  dispatch
}: LayoutInteraction) {
  const getStage = useCallback(() => transplantStageOf(getState()), [getState]);

  const changeStage = useCallback(
    (stage: TransplantStage) =>
      dispatch({ type: INTERACTION_EVENTS.transplantStageChanged, stage }),
    [dispatch]
  );

  const updateSession = useCallback(
    (change: SessionChange) => {
      const stage = getStage();
      if (!stage || stage.phase === TRANSPLANT_PHASES.done) return;
      changeStage({ ...stage, session: change(stage.session) });
    },
    [getStage, changeStage]
  );

  const getTrack = useCallback(() => viewOf(getStage()).track, [getStage]);

  const setTrack = useCallback(
    (track: GestureTrack | null) => {
      const stage = getStage();
      if (stage?.phase === TRANSPLANT_PHASES.placing) {
        changeStage({ ...stage, track });
      }
    },
    [getStage, changeStage]
  );

  const isSubmitting = useCallback(
    () => getStage()?.phase === TRANSPLANT_PHASES.submitting,
    [getStage]
  );

  const close = useCallback(
    (clearsSelection: boolean) =>
      dispatch({ type: INTERACTION_EVENTS.transplantClosed, clearsSelection }),
    [dispatch]
  );

  return {
    ...viewOf(transplantStageOf(state)),
    changeStage,
    updateSession,
    getTrack,
    setTrack,
    isSubmitting,
    close
  };
}
