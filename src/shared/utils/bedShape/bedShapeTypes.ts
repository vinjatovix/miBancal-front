import type { BedShape } from '../../../types/Bed/BedShape';

export const COLLISION_EPSILON_CM = 1e-6;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface BoundingBox {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export interface BedSize {
  readonly width: number;
  readonly height: number;
}

export interface ShapedBedSize extends BedSize {
  readonly shape: BedShape;
}

export interface BedPlacement extends BedSize {
  readonly shape: BedShape;
  readonly position: Point;
  readonly rotation: number;
}

export type BedOutline =
  | { readonly type: 'polygon'; readonly points: readonly Point[] }
  | {
      readonly type: 'circle';
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
    };

export type Footprint =
  | { readonly type: 'polygon'; readonly vertices: readonly Point[] }
  | {
      readonly type: 'circle';
      readonly center: Point;
      readonly radius: number;
    };

export type BedSizeDescription = 'sides' | 'diameter';

export interface BedShapeGeometry {
  readonly allowsRotation: boolean;
  readonly sizeDescription: BedSizeDescription;
  readonly containsLocalPoint: (size: BedSize, local: Point) => boolean;
  readonly containsLocalDisc: (
    size: BedSize,
    center: Point,
    radius: number
  ) => boolean;
  readonly outline: (size: BedSize) => BedOutline;
  readonly footprint: (placement: BedPlacement) => Footprint;
}
