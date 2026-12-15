import { useCallback, useEffect, useMemo, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import {
  calculateDirectrix,
  evaluatePermissiveBrushPlacement,
  generateDoubleRowPositions,
  generateSingleRowPositions,
  generateStaggeredTrianglePositions,
  resolveBrushStepSpacing
} from '../../../../components/beds/visualizer/utils/brushGeometry';
import {
  calculateVitalRadius,
  type SpatialCrop
} from '../../../../components/beds/visualizer/utils/spatialCollisions';
import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import { spaceOccupyingCrops } from '../../../../shared/utils/cropSpaceOccupancy';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  BrushCandidatePosition,
  BrushPatternType
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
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
}

function toObstacles(
  crops: readonly CropPlacementItem[]
): readonly SpatialCrop[] {
  return spaceOccupyingCrops(crops).map((crop) => ({
    id: crop.id,
    x: crop.position.x,
    y: crop.position.y,
    vitalRadius: crop.vitalRadius
  }));
}

function evaluateStroke(
  bed: ResolvedBed,
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  rawPositions: readonly Coordinates[],
  vitalRadius: number
) {
  return evaluatePermissiveBrushPlacement({
    rawPositions,
    vitalRadius,
    existingCrops: toObstacles(cropsByBed.get(bed.id) ?? []),
    bedDimensions: bed,
    enforcesSpacing: plantingRulesFor(bed.bedType).enforcesSpacing
  });
}

function placedMessage(planted: number): string {
  return planted === 1
    ? t('bed.placement.brush_result_one')
    : t('bed.placement.brush_result_all', { planted: String(planted) });
}

function applySeedbedStroke(
  positions: readonly Coordinates[],
  bed: ResolvedBed,
  plant: PlantListItem,
  placeHole: (
    center: Coordinates,
    bed: ResolvedBed,
    plant: PlacingPlant
  ) => readonly string[] | null,
  onSuccess: (message: string) => void,
  onWarning: (message: string) => void
): void {
  const placing = {
    plantId: plant.id,
    commonName: plant.identity.name.primary,
    vitalRadius: calculateVitalRadius(plant.traits.spacingCm?.min)
  };
  let plantedCount = 0;
  for (const pos of positions) {
    const placed = placeHole(pos, bed, placing);
    plantedCount += placed?.length ?? 0;
  }
  if (plantedCount === 0) {
    onWarning(t('bed.placement.brush_result_none'));
  } else {
    onSuccess(placedMessage(plantedCount));
  }
}

export function useLayoutBrushPlacement({
  isEnabled,
  beds,
  cropsByBed,
  activePlant,
  activeBedId,
  initialPattern = 'single-row',
  onAnnounceSuccess,
  onAnnounceWarning,
  onAnnounceError,
  addCrops,
  placeHole
}: UseLayoutBrushPlacementParams) {
  const [brushPattern, setBrushPattern] =
    useState<BrushPatternType>(initialPattern);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokeBed, setStrokeBed] = useState<ResolvedBed | null>(null);
  const [startPoint, setStartPoint] = useState<Coordinates | null>(null);
  const [currentPoint, setCurrentPoint] = useState<Coordinates | null>(null);

  const cancelStroke = useCallback(() => {
    setIsDrawing(false);
    setStrokeBed(null);
    setStartPoint(null);
    setCurrentPoint(null);
  }, []);

  useEffect(() => {
    if (!isDrawing) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelStroke();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawing, cancelStroke]);

  const activeBed = useMemo(
    () => beds.find((bed) => bed.id === activeBedId) ?? null,
    [beds, activeBedId]
  );
  const patternBed = strokeBed ?? activeBed;
  const effectivePattern: BrushPatternType = plantingRulesFor(
    patternBed?.bedType
  ).allowsBrushPatterns
    ? brushPattern
    : 'individual';

  const directrix = useMemo(() => {
    if (!startPoint || !currentPoint) return null;
    return calculateDirectrix(startPoint, currentPoint);
  }, [startPoint, currentPoint]);

  const rawPositions = useMemo(() => {
    if (!directrix || !activePlant) return [];
    if (effectivePattern === 'individual') {
      return [{ x: directrix.end.x, y: directrix.end.y }];
    }
    const spacing = resolveBrushStepSpacing(activePlant.traits.spacingCm?.min);
    if (effectivePattern === 'double-row') {
      return generateDoubleRowPositions(directrix, spacing);
    }
    if (effectivePattern === 'staggered-triangle') {
      return generateStaggeredTrianglePositions(directrix, spacing);
    }
    return generateSingleRowPositions(directrix, spacing);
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
      const targetBed = hitBed;
      const local = globalToBedLocal(targetBed, global);
      setStrokeBed(targetBed);
      setStartPoint(local);
      setCurrentPoint(local);
      setIsDrawing(true);
    },
    [isEnabled, activePlant, activeBedId, beds, onAnnounceError]
  );

  const handlePointerMove = useCallback(
    (global: Point) => {
      if (!isDrawing || !strokeBed) return;
      const local = globalToBedLocal(strokeBed, global);
      setCurrentPoint(local);
    },
    [isDrawing, strokeBed]
  );

  const handlePointerUp = useCallback(() => {
    if (
      !isDrawing ||
      !strokeBed ||
      !startPoint ||
      !currentPoint ||
      !activePlant ||
      !directrix
    ) {
      cancelStroke();
      return;
    }

    const vitalRadius = calculateVitalRadius(activePlant.traits.spacingCm?.min);

    if (strokeBed.bedType === 'seedbed' && placeHole) {
      applySeedbedStroke(
        rawPositions,
        strokeBed,
        activePlant,
        placeHole,
        onAnnounceSuccess,
        onAnnounceWarning
      );
      cancelStroke();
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

    cancelStroke();
  }, [
    isDrawing,
    strokeBed,
    startPoint,
    currentPoint,
    activePlant,
    directrix,
    cropsByBed,
    rawPositions,
    addCrops,
    placeHole,
    onAnnounceSuccess,
    onAnnounceWarning,
    cancelStroke
  ]);

  return {
    brushPattern: effectivePattern,
    allowsBrushPatterns: plantingRulesFor(activeBed?.bedType)
      .allowsBrushPatterns,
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
