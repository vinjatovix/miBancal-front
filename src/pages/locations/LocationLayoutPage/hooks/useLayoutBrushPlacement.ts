import { useCallback, useEffect, useMemo } from 'react';

import { t } from '../../../../i18n/core/t';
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
import { groupsByHole } from '../../../../shared/utils/sowingHole/holeSelection';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import {
  BRUSH_PATTERNS,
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
import { evaluateStroke } from './layoutBrushStroke';
import { resolveActiveBed } from './sowingSurfaces';
import { applySeedbedStroke, placedMessage } from './seedbedBrushStroke';
import type { PlacingPlant } from './useLayoutPalettePlacement';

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
  readonly placeHole?: (
    center: Coordinates,
    bed: ResolvedBed,
    plant: PlacingPlant
  ) => readonly string[] | null;
  readonly interaction?: LayoutInteraction;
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
  interaction
}: UseLayoutBrushPlacementParams) {
  const { state, getState, dispatch } = useSharedInteraction(
    interaction,
    restingState(LAYOUT_MODES.plants, { brushPattern: initialPattern })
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

  useEffect(() => {
    if (!isDrawing) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelStroke();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawing, cancelStroke]);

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

  const handlePointerDown = useCallback(
    (global: Point) => {
      if (!isEnabled) return;
      const hitBed = findBedAtPoint(beds, global);
      if (!hitBed) return;
      if (activeBedId && hitBed.id !== activeBedId) return;
      if (!activePlant) {
        onAnnounceError(t('bed.placement.brush_requires_plant'));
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
    [isEnabled, activePlant, activeBedId, beds, onAnnounceError, dispatch]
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

    const vitalRadius = calculateVitalRadius(activePlant.traits.spacingCm?.min);

    if (groupsByHole(strokeBed) && placeHole) {
      applySeedbedStroke(
        rawPositions,
        strokeBed,
        activePlant,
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
        result.accepted.map((pos) => ({
          bedId: strokeBed.id,
          plantId: activePlant.id,
          commonName: activePlant.identity.name.primary,
          vitalRadius,
          position: pos
        }))
      );
    }

    if (result.plantedCount === 0) {
      onAnnounceWarning(t('bed.placement.brush_result_none'));
    } else if (result.omittedCount > 0) {
      onAnnounceWarning(
        t('bed.placement.brush_result_summary', {
          planted: String(result.plantedCount),
          total: String(rawPositions.length),
          omitted: String(result.omittedCount)
        })
      );
    } else {
      onAnnounceSuccess(placedMessage(result.plantedCount));
    }
  }, [
    getState,
    dispatch,
    strokeBed,
    activePlant,
    cropsByBed,
    rawPositions,
    addCrops,
    placeHole,
    onAnnounceSuccess,
    onAnnounceWarning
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
