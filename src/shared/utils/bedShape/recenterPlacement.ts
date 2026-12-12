import {
  bedCenter,
  effectiveRotation,
  geometryForShape
} from './bedShapeGeometry';
import type { BedPlacement, Point } from './bedShapeTypes';
import { rotateVector } from './rotation';

export interface RecenteredPlacement {
  readonly position: Point;
  readonly rotation: number;
}

export function recenterPlacement(
  previous: BedPlacement,
  next: Pick<BedPlacement, 'shape' | 'width' | 'height'>
): RecenteredPlacement {
  const center = bedCenter(previous);
  const rotation = geometryForShape(next.shape).allowsRotation
    ? effectiveRotation(previous)
    : 0;
  const offset = rotateVector(
    { x: next.width / 2, y: next.height / 2 },
    rotation
  );
  return {
    position: { x: center.x - offset.x, y: center.y - offset.y },
    rotation
  };
}
