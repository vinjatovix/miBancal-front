import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { evaluateStoredPlacement } from './layoutPlantingOperations';
import type { CropMoveInput } from './useLayoutPlantingHistory';

export interface HoleMovePlan {
  readonly isValid: boolean;
  readonly moves: readonly CropMoveInput[];
}

export function planHoleMove(
  bed: PlantingBed,
  crops: readonly CropPlacementItem[],
  ids: ReadonlySet<string>,
  displacement: Coordinates
): HoleMovePlan {
  if (ids.size === 0) {
    return { isValid: true, moves: [] };
  }

  const fixedCrops = crops.filter((crop) => !ids.has(crop.id));
  const movingCrops = crops.filter((crop) => ids.has(crop.id));
  const moves: CropMoveInput[] = [];

  for (const crop of movingCrops) {
    const targetPosition: Coordinates = {
      x: crop.position.x + displacement.x,
      y: crop.position.y + displacement.y
    };

    const evaluation = evaluateStoredPlacement(
      bed,
      targetPosition,
      crop.vitalRadius,
      fixedCrops
    );

    if (evaluation.isOutOfBounds || evaluation.hasCollision) {
      return { isValid: false, moves: [] };
    }

    moves.push({
      id: crop.id,
      position: targetPosition
    });
  }

  return { isValid: true, moves };
}
