import { useCallback } from 'react';

import { canRotateBed } from '../../../../components/beds/layout/utils/layoutBedPresentation';
import type {
  DraftPlacement,
  ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import { bedTurnOf } from './interaction/interactionView';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { usePlanLock } from './interaction/usePlanLock';
import { samePlacement } from './placementEquality';
import {
  EDIT_ACTIONS,
  KEY_RUNS,
  type EditAction,
  type KeyRun
} from './useLayoutEditHistory';

export interface UseBedTurnParams {
  readonly interaction: LayoutInteraction;
  readonly placedBeds: readonly ResolvedBed[];
  readonly selectedId: string | null;
  readonly currentPlacement: (id: string) => DraftPlacement;
  readonly rotateBed: (id: string, rotation: number) => void;
  readonly pushHistory: (action: EditAction) => void;
}

export interface BedTurn {
  readonly rotateBedBy: (bedId: string, delta: number) => void;
  readonly setSelectedRotation: (rotation: number) => void;
  readonly endBedTurn: () => void;
}

export function useBedTurn({
  interaction,
  placedBeds,
  selectedId,
  currentPlacement,
  rotateBed,
  pushHistory
}: UseBedTurnParams): BedTurn {
  const { getState, dispatch } = interaction;
  const isLocked = usePlanLock(interaction);

  const recordTurn = useCallback(
    (
      bedId: string,
      from: DraftPlacement,
      to: DraftPlacement,
      keyRun?: KeyRun
    ) => {
      if (samePlacement(from, to)) return;
      pushHistory({ type: EDIT_ACTIONS.moveBed, bedId, from, to, keyRun });
    },
    [pushHistory]
  );

  const rotateBedBy = useCallback(
    (bedId: string, delta: number) => {
      if (isLocked()) return;
      const bed = placedBeds.find((item) => item.id === bedId);
      if (!canRotateBed(bed)) return;
      const { position, rotation } = bed;
      const turned = { position, rotation: rotation + delta };
      rotateBed(bedId, turned.rotation);
      recordTurn(bedId, { position, rotation }, turned);
    },
    [isLocked, placedBeds, rotateBed, recordTurn]
  );

  const setSelectedRotation = useCallback(
    (rotation: number) => {
      if (isLocked()) return;
      const bed = placedBeds.find((item) => item.id === selectedId);
      if (!canRotateBed(bed)) return;
      rotateBed(bed.id, rotation);
      if (bedTurnOf(getState())) return;
      recordTurn(
        bed.id,
        { position: bed.position, rotation: bed.rotation },
        { position: bed.position, rotation },
        KEY_RUNS.turn
      );
    },
    [isLocked, placedBeds, selectedId, rotateBed, getState, recordTurn]
  );

  const endBedTurn = useCallback(() => {
    const turn = bedTurnOf(getState());
    dispatch({ type: INTERACTION_EVENTS.itemGestureEnded });
    if (turn) recordTurn(turn.id, turn.placement, currentPlacement(turn.id));
  }, [getState, dispatch, currentPlacement, recordTurn]);

  return { rotateBedBy, setSelectedRotation, endBedTurn };
}
