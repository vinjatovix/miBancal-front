import { useCallback, useMemo, useState } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { localPointInBed } from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { calculateDirectrix } from '../../../../components/beds/visualizer/utils/brushGeometry';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import { TOAST_VARIANTS } from '../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../shared/toast/useToast';
import { SEEDBED_TYPE } from '../../../../types/Bed/Bed';
import {
  BRUSH_PATTERNS,
  type BrushCandidatePosition,
  type BrushDirectrix,
  type BrushPatternType,
  type PointerHover
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { SOWING_GESTURES } from './interaction/gestureTypes';
import {
  isBrushReadyForUnplaced,
  unplacedStrokeOf
} from './interaction/interactionView';
import { RESTING_BRUSH_STATE } from './interaction/layoutInteractionReducer';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import type { TransplantDistribution } from './transplantDistribution';
import { distributeUnplacedStroke } from './unplacedStrokeDistribution';
import type { UnplacedPlacement } from './useLayoutEditHistory';

export interface UseUnplacedStrokeParams {
  readonly beds: readonly ResolvedBed[];
  readonly activeBedId: string | null;
  readonly pattern: BrushPatternType;
  readonly markedCrops: readonly UnplacedCrop[];
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly placeUnplaced: (placements: readonly UnplacedPlacement[]) => void;
  readonly interaction?: LayoutInteraction;
}

export interface UnplacedStrokePreview {
  readonly directrix: BrushDirectrix;
  readonly candidates: readonly BrushCandidatePosition[];
}

export interface UnplacedStrokeControls {
  readonly isActive: boolean;
  readonly bedId: string | null;
  readonly preview: UnplacedStrokePreview | null;
  readonly down: (global: Point) => void;
  readonly move: (global: Point) => void;
  readonly up: () => void;
  readonly cancel: () => void;
  readonly hover: (hover: PointerHover | null) => void;
}

function candidatesOf(
  pending: readonly UnplacedCrop[],
  { positions, omitted }: TransplantDistribution
): readonly BrushCandidatePosition[] {
  const free = pending.flatMap(({ id, vitalRadius }) => {
    const position = positions.get(id);
    return position ? [{ position, vitalRadius, isValid: true }] : [];
  });
  const conflicting = omitted.map(({ position, vitalRadius }) => ({
    position,
    vitalRadius,
    isValid: false
  }));
  return [...free, ...conflicting].map((candidate, itemIndex) => ({
    ...candidate,
    rowIndex: 0,
    itemIndex
  }));
}

function missingMessage(placed: number, missing: number): string {
  if (placed === 0) {
    return missing === 1
      ? t('transplant.unplaced.none_fits_one')
      : t('transplant.unplaced.none_fits', { missing });
  }
  const params = { placed, total: placed + missing, missing };
  return missing === 1
    ? t('transplant.unplaced.partial_one', params)
    : t('transplant.unplaced.partial', params);
}

export function useUnplacedStroke({
  beds,
  activeBedId,
  pattern,
  markedCrops,
  effectiveCropsByBed,
  placeUnplaced,
  interaction
}: UseUnplacedStrokeParams): UnplacedStrokeControls {
  const { state, getState, dispatch } = useSharedInteraction(
    interaction,
    RESTING_BRUSH_STATE
  );
  const { showToast } = useToastActions();
  const [hovered, setHovered] = useState<Point | null>(null);
  const drawn = unplacedStrokeOf(state);
  const isActive = isBrushReadyForUnplaced(state) && markedCrops.length > 0;
  const bedId = drawn?.bedId ?? activeBedId;
  if (!isActive && hovered) setHovered(null);

  const markedBedId = markedCrops[0]?.bedId;
  const stroke = useMemo(() => {
    if (drawn) return drawn;
    const at = hovered && localPointInBed(beds, bedId, hovered);
    return at && { start: at, current: at };
  }, [drawn, hovered, beds, bedId]);

  const bed = beds.find((candidate) => candidate.id === bedId);
  const distribution = useMemo(() => {
    if (!isActive || !bed || !stroke || bed.id !== markedBedId) return null;
    return distributeUnplacedStroke(
      {
        bed,
        destinationCrops: effectiveCropsByBed.get(bed.id) ?? [],
        items: markedCrops
      },
      pattern,
      stroke
    );
  }, [
    isActive,
    bed,
    stroke,
    markedBedId,
    markedCrops,
    pattern,
    effectiveCropsByBed
  ]);

  const preview = useMemo(
    () =>
      stroke && distribution
        ? {
            directrix: calculateDirectrix(stroke.start, stroke.current),
            candidates: candidatesOf(markedCrops, distribution)
          }
        : null,
    [stroke, distribution, markedCrops]
  );

  const warn = useCallback(
    (message: string) =>
      showToast({ message, variant: TOAST_VARIANTS.warning }),
    [showToast]
  );

  const down = useCallback(
    (global: Point) => {
      const at = localPointInBed(beds, bedId, global);
      if (!isActive || !at || !bedId) return;
      setHovered(null);
      if (bedId !== markedBedId) {
        const markedBed = beds.find(({ id }) => id === markedBedId);
        warn(
          t('transplant.unplaced.other_bed', { bed: markedBed?.name ?? '' })
        );
        return;
      }
      dispatch({
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture: {
          kind: SOWING_GESTURES.unplacedStroke,
          bedId,
          cropIds: new Set(markedCrops.map((crop) => crop.id)),
          start: at,
          current: at
        }
      });
    },
    [beds, bedId, isActive, markedBedId, markedCrops, dispatch, warn]
  );

  const move = useCallback(
    (global: Point) => {
      const current = localPointInBed(beds, bedId, global);
      if (!current) return;
      dispatch({
        type: INTERACTION_EVENTS.sowingGestureMoved,
        kind: SOWING_GESTURES.unplacedStroke,
        current
      });
    },
    [beds, bedId, dispatch]
  );

  const up = useCallback(() => {
    if (!unplacedStrokeOf(getState())) return;
    dispatch({ type: INTERACTION_EVENTS.sowingGestureEnded });
    if (!distribution) return;
    const placements = [...distribution.positions].map(
      ([cropId, position]) => ({ cropId, position })
    );
    const placed = placements.length;
    if (placed > 0) placeUnplaced(placements);
    const placesOneByOne =
      pattern === BRUSH_PATTERNS.individual && bed?.bedType !== SEEDBED_TYPE;
    const missing = distribution.unfitted.length;
    if (missing === 0 || (placesOneByOne && placed > 0)) return;
    warn(missingMessage(placed, missing));
  }, [getState, dispatch, distribution, placeUnplaced, pattern, bed, warn]);

  const cancel = useCallback(
    () => dispatch({ type: INTERACTION_EVENTS.gestureCancelled }),
    [dispatch]
  );

  const hover = useCallback(
    (next: PointerHover | null) => setHovered(next?.global ?? null),
    []
  );

  return { isActive, bedId, preview, down, move, up, cancel, hover };
}
