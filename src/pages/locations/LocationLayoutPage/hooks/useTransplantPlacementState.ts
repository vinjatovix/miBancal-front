import { useCallback, useMemo, useState } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { localPointInBed } from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { TOAST_VARIANTS } from '../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../shared/toast/useToast';
import type { PointerHover } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { strokeMissingMessage } from './strokeMissingMessage';
import { buildTransplantLayer } from './transplantLayerModel';
import { transplantPlacementEdits } from './transplantPlacementEdits';
import type { useTransplantStage } from './interaction/useTransplantStage';
import {
  placedTargets,
  placementContextFor,
  TRANSPLANT_PHASES
} from './transplantSession';
import type { UnplacedStroke } from './unplacedStrokeDistribution';
import {
  placedAt,
  useTransplantPlacingGesture
} from './useTransplantPlacingGesture';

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
  const { phase, session, track } = stage;
  const { showToast } = useToastActions();
  const [hovered, setHovered] = useState<Point | null>(null);
  const isPlacing = phase === TRANSPLANT_PHASES.placing;
  if (!isPlacing && hovered) setHovered(null);

  const context = useMemo(
    () => placementContextFor(session, beds, effectiveCropsByBed),
    [session, beds, effectiveCropsByBed]
  );
  const placed = useMemo(() => placedTargets(session), [session]);
  const destinationBedId = isPlacing ? (context?.bed.id ?? null) : null;
  const edits = transplantPlacementEdits(session, context, stage.updateSession);

  const placeStroke = (stroke: UnplacedStroke) => {
    const result = edits.place(stroke);
    if (!result || !session) return;
    const message = strokeMissingMessage({
      ...result,
      pattern: session.pattern,
      bedType: context?.bed.bedType
    });
    if (message !== null)
      showToast({ message, variant: TOAST_VARIANTS.warning });
  };

  const gesture = useTransplantPlacingGesture({
    beds,
    destinationBedId,
    placed,
    track,
    getTrack: stage.getTrack,
    setTrack: stage.setTrack,
    onStroke: placeStroke,
    onDragPlaced: edits.dragPlaced,
    onUnplace: edits.unplace
  });

  const hasPending = (session?.placement.pending.length ?? 0) > 0;
  const hoverStroke = useMemo(() => {
    if (track || !hovered || !hasPending) return null;
    const at = localPointInBed(beds, destinationBedId, hovered);
    return at && placedAt(placed, at) === null
      ? { start: at, current: at }
      : null;
  }, [track, hovered, hasPending, beds, destinationBedId, placed]);

  const showsLayer =
    isPlacing ||
    phase === TRANSPLANT_PHASES.resolvingPending ||
    phase === TRANSPLANT_PHASES.submitting;
  const previewStroke = gesture.stroke ?? hoverStroke;
  const layer = useMemo(
    () =>
      showsLayer
        ? buildTransplantLayer(session, context, previewStroke, gesture.drag)
        : null,
    [showsLayer, session, context, previewStroke, gesture.drag]
  );

  const { pointerDown: startGesture } = gesture;
  const pointerDown = useCallback(
    (global: Point) => {
      setHovered(null);
      startGesture(global);
    },
    [startGesture]
  );
  const hover = useCallback(
    (next: PointerHover | null) => setHovered(next?.global ?? null),
    []
  );

  return {
    context,
    cancelGesture: gesture.cancelGesture,
    layer,
    placingGesture: {
      pointerDown,
      pointerMove: gesture.pointerMove,
      pointerUp: gesture.pointerUp,
      cancel: gesture.cancelGesture,
      hover,
      dragPlaced: edits.dragPlaced,
      unplace: edits.unplace
    }
  };
}
