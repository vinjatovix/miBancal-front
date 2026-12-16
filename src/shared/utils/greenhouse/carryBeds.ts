import type { ResolvedGreenhouse } from '../../../components/beds/layout/utils/layoutTypes';
import {
  bedCenter,
  bedFootprint,
  effectiveRotation,
  geometryForShape
} from '../bedShape/bedShapeGeometry';
import type { Point } from '../bedShape/bedShapeTypes';
import { footprintContains } from '../bedShape/footprintContainment';
import { rotateVector } from '../bedShape/rotation';
import { greenhouseFootprint } from './greenhousePlacement';
import type { LayoutBed } from './layoutRules';

const PRECISION = 1e9;

function round(value: number): number {
  return Math.round(value * PRECISION) / PRECISION || 0;
}

function normalizeDegrees(value: number): number {
  return ((Math.round(value) % 360) + 360) % 360;
}

export function capturedBeds<B extends LayoutBed>(
  greenhouse: ResolvedGreenhouse,
  beds: readonly B[]
): readonly B[] {
  const wall = greenhouseFootprint(greenhouse);
  return beds.filter((bed) => footprintContains(wall, bedFootprint(bed)));
}

export function translateCarried<B extends LayoutBed>(
  beds: readonly B[],
  dx: number,
  dy: number
): readonly B[] {
  return beds.map((bed) => ({
    ...bed,
    position: { x: bed.position.x + dx, y: bed.position.y + dy }
  }));
}

function rotateAround(point: Point, pivot: Point, delta: number): Point {
  const turned = rotateVector(
    { x: point.x - pivot.x, y: point.y - pivot.y },
    delta
  );
  return { x: pivot.x + turned.x, y: pivot.y + turned.y };
}

export function rotateCarried<B extends LayoutBed>(
  beds: readonly B[],
  pivot: Point,
  delta: number
): readonly B[] {
  return beds.map((bed) => {
    const center = rotateAround(bedCenter(bed), pivot, delta);
    const rotation = geometryForShape(bed.shape).allowsRotation
      ? normalizeDegrees(bed.rotation + delta)
      : bed.rotation;
    const half = rotateVector(
      { x: bed.width / 2, y: bed.height / 2 },
      effectiveRotation({ ...bed, rotation })
    );
    return {
      ...bed,
      rotation,
      position: { x: round(center.x - half.x), y: round(center.y - half.y) }
    };
  });
}
