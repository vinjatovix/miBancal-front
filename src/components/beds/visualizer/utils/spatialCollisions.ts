import type {
  PerimeterEvaluation,
  SpatialCollision
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { isLocalPointInBed } from '../../../../shared/utils/bedShape/bedShapeGeometry';
import {
  COLLISION_EPSILON_CM,
  type ShapedBedSize
} from '../../../../shared/utils/bedShape/bedShapeTypes';

export const DEFAULT_VITAL_RADIUS_CM = 15;

export interface SpatialCrop {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly vitalRadius: number;
}

export interface SpatialPoint {
  readonly x: number;
  readonly y: number;
}

export function calculateVitalRadius(spacingCmMin?: number | null): number {
  if (
    spacingCmMin === undefined ||
    spacingCmMin === null ||
    spacingCmMin <= 0
  ) {
    return DEFAULT_VITAL_RADIUS_CM;
  }
  return spacingCmMin / 2;
}

export function calculateDistance(p1: SpatialPoint, p2: SpatialPoint): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

export function violatesSpacing(
  distance: number,
  requiredDistance: number
): boolean {
  return distance < requiredDistance + COLLISION_EPSILON_CM;
}

export function evaluateCollision(
  p1: SpatialPoint & { readonly vitalRadius: number },
  p2: SpatialPoint & { readonly vitalRadius: number }
): boolean {
  return violatesSpacing(
    calculateDistance(p1, p2),
    p1.vitalRadius + p2.vitalRadius
  );
}

export function evaluatePlacementCollision(
  position: SpatialPoint,
  vitalRadius: number,
  crops: readonly SpatialCrop[],
  ignoreCropId?: string
): boolean {
  return crops.some(
    (crop) =>
      crop.id !== ignoreCropId &&
      evaluateCollision({ ...position, vitalRadius }, crop)
  );
}

export function findCollisions(
  crops: readonly SpatialCrop[]
): readonly SpatialCollision[] {
  const collisions: SpatialCollision[] = [];

  for (let i = 0; i < crops.length; i += 1) {
    for (let j = i + 1; j < crops.length; j += 1) {
      const a = crops[i];
      const b = crops[j];
      const distance = calculateDistance(a, b);
      const requiredDistance = a.vitalRadius + b.vitalRadius;
      if (violatesSpacing(distance, requiredDistance)) {
        collisions.push({
          cropIdA: a.id,
          cropIdB: b.id,
          distance,
          requiredDistance
        });
      }
    }
  }

  return collisions;
}

export function evaluatePerimeter(
  crop: SpatialCrop,
  bedDimensions: ShapedBedSize
): PerimeterEvaluation {
  const isCenterInside = isLocalPointInBed(bedDimensions, crop);

  const overflowEdges = {
    left: crop.x - crop.vitalRadius < 0,
    right: crop.x + crop.vitalRadius > bedDimensions.width,
    top: crop.y - crop.vitalRadius < 0,
    bottom: crop.y + crop.vitalRadius > bedDimensions.height
  };

  const isOverflowing =
    overflowEdges.left ||
    overflowEdges.right ||
    overflowEdges.top ||
    overflowEdges.bottom;

  return {
    cropId: crop.id,
    isCenterInside,
    isOverflowing,
    overflowEdges
  };
}
