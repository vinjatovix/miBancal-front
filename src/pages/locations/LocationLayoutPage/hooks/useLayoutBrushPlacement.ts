import { useCallback, useMemo } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import {
  LAYOUT_MODES,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { calculateDirectrix } from '../../../../components/beds/visualizer/utils/brushGeometry';
import { brushPatternPositions } from '../../../../components/beds/visualizer/utils/brushPatternPositions';
import { calculateVitalRadius } from '../../../../components/beds/visualizer/utils/spatialCollisions';
import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import { isOnCropMark } from '../../../../shared/utils/sowingHole/holeMarks';
import { groupsByHole } from '../../../../shared/utils/sowingHole/holeSelection';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS,
  type BrushCandidatePosition,
  type BrushPatternType
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import { restingState } from './interaction/layoutInteractionReducer';
import {
  SOWING_GESTURES,
  type StrokeGesture
} from './interaction/gestureTypes';
import { sowingGestureOf } from './interaction/interactionView';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionState
} from './interaction/layoutInteractionTypes';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import { announceStrokeResult } from './brushStrokeFeedback';
import { evaluateStroke, strokeCreations } from './layoutBrushStroke';
import { resolveActiveBed } from './sowingSurfaces';
import { applySeedbedStroke } from './seedbedBrushStroke';
import { toPlacingPlant, type PlaceHole } from './useLayoutPalettePlacement';
import type { StrokeOrigin } from './useNewCropOrigin';

export interface UseLayoutBrushPlacementParams {
  readonly isEnabled: boolean;
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly activePlant: PlantListItem | null;
  readonly activeBedId: string | null;
  readonly initialPattern?: BrushPatternType;
  readonly onAnnounceSuccess: (message: string) => void;
  readonly onAnnounceWarning: (message: string) => void;
  readonly onAnnounceError: (message: string) => void;
  readonly addCrops: (inputs: readonly LayoutCreateInput[]) => void;
  readonly placeHole?: PlaceHole;
  readonly interaction?: LayoutInteraction;
  readonly sowingDay: string | null;
  readonly origin?: StrokeOrigin;
}

function strokeOf(state: LayoutInteractionState): StrokeGesture | null {
  const gesture = sowingGestureOf(state);
  return gesture?.kind === SOWING_GESTURES.stroke ? gesture : null;
}

function resolveStrokeBed(
  beds: readonly ResolvedBed[],
  stroke: StrokeGesture | null
): ResolvedBed | null {
  return beds.find((bed) => bed.id === stroke?.bedId) ?? null;
}

export function useLayoutBrushPlacement({
  isEnabled,
  beds,
  cropsByBed,
  activePlant,
  activeBedId,
  initialPattern = BRUSH_PATTERNS.singleRow,
  onAnnounceSuccess,
  onAnnounceWarning,
  onAnnounceError,
  addCrops,
  placeHole,
  interaction,
  sowingDay,
  origin
}: UseLayoutBrushPlacementParams) {
  const { state, getState, dispatch } = useSharedInteraction(
    interaction,
    restingState(LAYOUT_MODES.plants, {
      sowingTool: PLANTING_TOOLS.brush,
      brushPattern: initialPattern
    })
  );
  const stroke = strokeOf(state);
  const isDrawing = stroke !== null;
  const strokeBed = resolveStrokeBed(beds, stroke);

  const setBrushPattern = useCallback(
    (pattern: BrushPatternType) =>
      dispatch({ type: INTERACTION_EVENTS.patternChosen, pattern }),
    [dispatch]
  );

  const cancelStroke = useCallback(() => {
    if (!strokeOf(getState())) return;
    dispatch({ type: INTERACTION_EVENTS.gestureCancelled });
  }, [getState, dispatch]);

  const activeBed = useMemo(
    () => resolveActiveBed(beds, activeBedId),
    [beds, activeBedId]
  );
  const patternBed = strokeBed ?? activeBed;
  const effectivePattern: BrushPatternType = plantingRulesFor(
    patternBed?.bedType
  ).allowsBrushPatterns
    ? state.brushPattern
    : BRUSH_PATTERNS.individual;

  const directrix = useMemo(
    () => (stroke ? calculateDirectrix(stroke.start, stroke.current) : null),
    [stroke]
  );

  const rawPositions = useMemo(() => {
    if (!directrix || !activePlant) return [];
    return brushPatternPositions(
      effectivePattern,
      directrix,
      activePlant.traits.spacingCm?.min
    );
  }, [directrix, activePlant, effectivePattern]);

  const candidates = useMemo((): readonly BrushCandidatePosition[] => {
    if (rawPositions.length === 0 || !activePlant || !strokeBed) return [];
    const vitalRadius = calculateVitalRadius(activePlant.traits.spacingCm?.min);
    return evaluateStroke(strokeBed, cropsByBed, rawPositions, vitalRadius)
      .candidates;
  }, [rawPositions, activePlant, strokeBed, cropsByBed]);

  const refusalFor = useCallback(
    ({ bedType }: ResolvedBed): string | undefined =>
      sowingDay === null
        ? t('cropDetails.sowingDay.required')
        : origin?.blockReasonFor(bedType),
    [sowingDay, origin]
  );

  const handlePointerDown = useCallback(
    (global: Point) => {
      if (!isEnabled) return;
      const hitBed = findBedAtPoint(beds, global);
      if (!hitBed) return;
      if (activeBedId && hitBed.id !== activeBedId) return;
      if (!activePlant) {
        onAnnounceWarning(t('bed.placement.brush_requires_plant'));
        return;
      }
      const refusal = refusalFor(hitBed);
      if (refusal) {
        onAnnounceError(refusal);
        return;
      }
      const local = globalToBedLocal(hitBed, global);
      dispatch({
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture: {
          kind: SOWING_GESTURES.stroke,
          bedId: hitBed.id,
          start: local,
          current: local
        },
        plant: activePlant
      });
    },
    [
      isEnabled,
      activePlant,
      activeBedId,
      beds,
      refusalFor,
      onAnnounceWarning,
      onAnnounceError,
      dispatch
    ]
  );

  const handlePointerMove = useCallback(
    (global: Point) => {
      const bed = resolveStrokeBed(beds, strokeOf(getState()));
      if (!bed) return;
      dispatch({
        type: INTERACTION_EVENTS.sowingGestureMoved,
        kind: SOWING_GESTURES.stroke,
        current: globalToBedLocal(bed, global)
      });
    },
    [beds, getState, dispatch]
  );

  const handlePointerUp = useCallback(() => {
    if (!strokeOf(getState())) return;
    dispatch({ type: INTERACTION_EVENTS.sowingGestureEnded });
    if (!strokeBed || !activePlant) return;
    const refusal = refusalFor(strokeBed);
    if (sowingDay === null || refusal) {
      if (refusal) onAnnounceError(refusal);
      return;
    }
    const strokeOrigin = origin?.originFor(strokeBed.bedType);

    const vitalRadius = calculateVitalRadius(activePlant.traits.spacingCm?.min);

    if (groupsByHole(strokeBed) && placeHole) {
      const crops = cropsByBed.get(strokeBed.id) ?? [];
      applySeedbedStroke(
        rawPositions.filter((position) => !isOnCropMark(position, crops)),
        strokeBed,
        { ...toPlacingPlant(activePlant), origin: strokeOrigin },
        placeHole,
        onAnnounceSuccess,
        onAnnounceWarning
      );
      return;
    }

    const result = evaluateStroke(
      strokeBed,
      cropsByBed,
      rawPositions,
      vitalRadius
    );

    if (result.accepted.length > 0) {
      addCrops(
        strokeCreations(result.accepted, {
          bedId: strokeBed.id,
          plant: activePlant,
          vitalRadius,
          sownAt: sowingDay,
          origin: strokeOrigin,
          boughtSeedling: origin?.boughtSeedling
        })
      );
    }

    announceStrokeResult(result, rawPositions.length, {
      onAnnounceSuccess,
      onAnnounceWarning
    });
  }, [
    getState,
    dispatch,
    strokeBed,
    activePlant,
    cropsByBed,
    rawPositions,
    addCrops,
    placeHole,
    sowingDay,
    origin,
    refusalFor,
    onAnnounceSuccess,
    onAnnounceWarning,
    onAnnounceError
  ]);

  return {
    brushPattern: effectivePattern,
    setBrushPattern,
    isDrawing,
    strokeBedId: strokeBed?.id ?? null,
    directrix,
    candidates,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    cancelStroke
  };
}
