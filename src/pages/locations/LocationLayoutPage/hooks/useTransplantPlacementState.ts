import { useMemo } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { buildTransplantLayer } from './transplantLayerModel';
import { transplantPlacementEdits } from './transplantPlacementEdits';
import type { useTransplantStage } from './interaction/useTransplantStage';
import {
  placedTargets,
  placementContextFor,
  TRANSPLANT_PHASES
} from './transplantSession';
import { useTransplantPlacingGesture } from './useTransplantPlacingGesture';

export interface UseTransplantPlacementStateParams {
  readonly stage: ReturnType<typeof useTransplantStage>;
  readonly beds: readonly ResolvedBed[];
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
}

export function useTransplantPlacementState({
  stage,
  beds,
  effectiveCropsByBed
}: UseTransplantPlacementStateParams) {
  const { phase, session } = stage;
  const context = useMemo(
    () => placementContextFor(session, beds, effectiveCropsByBed),
    [session, beds, effectiveCropsByBed]
  );
  const edits = transplantPlacementEdits(context, stage.updateSession);
  const gesture = useTransplantPlacingGesture({
    beds,
    destinationBedId:
      phase === TRANSPLANT_PHASES.placing ? (context?.bed.id ?? null) : null,
    placed: placedTargets(session),
    track: stage.track,
    getTrack: stage.getTrack,
    setTrack: stage.setTrack,
    onGesture: edits.place,
    onDragPlaced: edits.dragPlaced,
    onUnplace: edits.unplace
  });
  const showsLayer =
    phase === TRANSPLANT_PHASES.placing ||
    phase === TRANSPLANT_PHASES.submitting;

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
