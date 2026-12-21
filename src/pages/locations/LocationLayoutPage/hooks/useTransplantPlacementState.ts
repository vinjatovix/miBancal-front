import { useMemo, type Dispatch, type SetStateAction } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { buildTransplantLayer } from './transplantLayerModel';
import { transplantPlacementEdits } from './transplantPlacementEdits';
import {
  placedTargets,
  placementContextFor,
  type TransplantPhase,
  type TransplantSession
} from './transplantSession';
import { useTransplantPlacingGesture } from './useTransplantPlacingGesture';

export interface UseTransplantPlacementStateParams {
  readonly phase: TransplantPhase;
  readonly session: TransplantSession | null;
  readonly setSession: Dispatch<SetStateAction<TransplantSession | null>>;
  readonly beds: readonly ResolvedBed[];
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
}

export function useTransplantPlacementState({
  phase,
  session,
  setSession,
  beds,
  effectiveCropsByBed
}: UseTransplantPlacementStateParams) {
  const context = useMemo(
    () => placementContextFor(session, beds, effectiveCropsByBed),
    [session, beds, effectiveCropsByBed]
  );
  const edits = transplantPlacementEdits(context, setSession);
  const gesture = useTransplantPlacingGesture({
    beds,
    destinationBedId: phase === 'placing' ? (context?.bed.id ?? null) : null,
    placed: placedTargets(session),
    onGesture: edits.place,
    onDragPlaced: edits.dragPlaced,
    onUnplace: edits.unplace
  });
  const showsLayer = phase === 'placing' || phase === 'submitting';

  return {
    context,
    cancelGesture: gesture.cancelGesture,
    layer: showsLayer
      ? buildTransplantLayer(session, context, gesture.gesture, gesture.drag)
      : null,
    placingGesture: {
      pointerDown: gesture.pointerDown,
      pointerMove: gesture.pointerMove,
      pointerUp: gesture.pointerUp,
      dragPlaced: edits.dragPlaced,
      unplace: edits.unplace
    }
  };
}
