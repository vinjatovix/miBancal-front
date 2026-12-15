import type { BedShapeGeometry, BedSize, Point } from './bedShapeTypes';
import { rotateVector, translate } from './rotation';

function corners(size: BedSize): readonly Point[] {
  return [
    { x: 0, y: 0 },
    { x: size.width, y: 0 },
    { x: size.width, y: size.height },
    { x: 0, y: size.height }
  ];
}

export const rectangleGeometry: BedShapeGeometry = {
  allowsRotation: true,
  sizeDescription: 'sides',
  containsLocalPoint: (size, local) =>
    local.x >= 0 &&
    local.x <= size.width &&
    local.y >= 0 &&
    local.y <= size.height,
  containsLocalDisc: (size, center, radius) =>
    center.x - radius >= 0 &&
    center.x + radius <= size.width &&
    center.y - radius >= 0 &&
    center.y + radius <= size.height,
  outline: (size) => ({ type: 'polygon', points: corners(size) }),
  footprint: (placement) => ({
    type: 'polygon',
    vertices: corners(placement).map((corner) =>
      translate(placement.position, rotateVector(corner, placement.rotation))
    )
  })
};
