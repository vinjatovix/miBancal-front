import type { BedShapeGeometry, BedSize, Point } from './bedShapeTypes';
import { translate } from './rotation';

function localCenter(size: BedSize): Point {
  return { x: size.width / 2, y: size.height / 2 };
}

function radius(size: BedSize): number {
  return size.width / 2;
}

export const circleGeometry: BedShapeGeometry = {
  allowsRotation: false,
  sizeDescription: 'diameter',
  containsLocalPoint: (size, local) => {
    const center = localCenter(size);
    return Math.hypot(local.x - center.x, local.y - center.y) <= radius(size);
  },
  outline: (size) => {
    const center = localCenter(size);
    return { type: 'circle', cx: center.x, cy: center.y, r: radius(size) };
  },
  footprint: (placement) => ({
    type: 'circle',
    center: translate(placement.position, localCenter(placement)),
    radius: radius(placement)
  })
};
