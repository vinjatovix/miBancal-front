import {
  isKnownBedShapeKind,
  type BedShape,
  type KnownBedShapeKind
} from '../../../types/Bed/BedShape';
import type {
  BedPlacement,
  BedShapeGeometry,
  Footprint,
  Point,
  ShapedBedSize
} from './bedShapeTypes';
import { circleGeometry } from './circleGeometry';
import { rectangleGeometry } from './rectangleGeometry';
import { rotateVector, translate } from './rotation';

export const BED_SHAPE_GEOMETRIES: Readonly<
  Record<KnownBedShapeKind, BedShapeGeometry>
> = {
  rectangle: rectangleGeometry,
  circle: circleGeometry
};

export function geometryForShape(shape: BedShape): BedShapeGeometry {
  return isKnownBedShapeKind(shape.kind)
    ? BED_SHAPE_GEOMETRIES[shape.kind]
    : rectangleGeometry;
}

export function effectiveRotation(
  placement: Pick<BedPlacement, 'shape' | 'rotation'>
): number {
  return geometryForShape(placement.shape).allowsRotation
    ? placement.rotation
    : 0;
}

export function isLocalPointInBed(bed: ShapedBedSize, local: Point): boolean {
  return geometryForShape(bed.shape).containsLocalPoint(bed, local);
}

export function isLocalDiscInBed(
  bed: ShapedBedSize,
  center: Point,
  radius: number
): boolean {
  return geometryForShape(bed.shape).containsLocalDisc(bed, center, radius);
}

export function bedFootprint(placement: BedPlacement): Footprint {
  return geometryForShape(placement.shape).footprint(placement);
}

export function bedCenter(placement: BedPlacement): Point {
  const halfDiagonal = { x: placement.width / 2, y: placement.height / 2 };
  return translate(
    placement.position,
    rotateVector(halfDiagonal, effectiveRotation(placement))
  );
}
