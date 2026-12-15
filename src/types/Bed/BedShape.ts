export const KNOWN_BED_SHAPE_KINDS = ['rectangle', 'circle'] as const;
export type KnownBedShapeKind = (typeof KNOWN_BED_SHAPE_KINDS)[number];

export interface BedShape {
  readonly kind: string;
  readonly [property: string]: unknown;
}

export interface RectangleBedShape {
  readonly kind: 'rectangle';
}

export interface CircleBedShape {
  readonly kind: 'circle';
}

export type BedShapeInput = RectangleBedShape | CircleBedShape;

export function isKnownBedShapeKind(kind: string): kind is KnownBedShapeKind {
  return (KNOWN_BED_SHAPE_KINDS as readonly string[]).includes(kind);
}

export function toBedShapeInput(kind: KnownBedShapeKind): BedShapeInput {
  return { kind };
}
