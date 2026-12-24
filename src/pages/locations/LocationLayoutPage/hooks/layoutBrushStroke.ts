import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  evaluatePermissiveBrushPlacement,
  type PermissiveBrushEvaluationResult
} from '../../../../components/beds/visualizer/utils/brushGeometry';
import type { SpatialCrop } from '../../../../components/beds/visualizer/utils/spatialCollisions';
import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import { spaceOccupyingCrops } from '../../../../shared/utils/cropSpaceOccupancy';
import { isOnCropMark } from '../../../../shared/utils/sowingHole/holeMarks';
import { groupsByHole } from '../../../../shared/utils/sowingHole/holeSelection';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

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

export function evaluateStroke(
  bed: ResolvedBed,
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  rawPositions: readonly Coordinates[],
  vitalRadius: number
): PermissiveBrushEvaluationResult {
  const crops = cropsByBed.get(bed.id) ?? [];
  return evaluatePermissiveBrushPlacement({
    rawPositions,
    vitalRadius,
    existingCrops: toObstacles(crops),
    bedDimensions: bed,
    enforcesSpacing: plantingRulesFor(bed.bedType).enforcesSpacing,
    isTaken: groupsByHole(bed)
      ? (position) => isOnCropMark(position, crops)
      : undefined
  });
}
