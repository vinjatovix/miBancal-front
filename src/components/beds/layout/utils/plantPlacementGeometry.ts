import {
  effectiveRotation,
  isLocalPointInBed
} from '../../../../shared/utils/bedShape/bedShapeGeometry';
import type { ShapedBedSize } from '../../../../shared/utils/bedShape/bedShapeTypes';
import type { Point } from './layoutGeometry';
import type { ResolvedBed } from './layoutTypes';

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function globalToBedLocal(bed: ResolvedBed, global: Point): Point {
  const radians = degreesToRadians(-effectiveRotation(bed));
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const dx = global.x - bed.position.x;
  const dy = global.y - bed.position.y;
  return {
    x: dx * cos - dy * sin,
    y: dx * sin + dy * cos
  };
}

export function isLocalPointInsideBed(
  bed: ShapedBedSize,
  local: Point
): boolean {
  return isLocalPointInBed(bed, local);
}

export function findBedAtPoint(
  beds: readonly ResolvedBed[],
  global: Point
): ResolvedBed | null {
  for (let index = beds.length - 1; index >= 0; index -= 1) {
    const bed = beds[index];
    if (isLocalPointInsideBed(bed, globalToBedLocal(bed, global))) {
      return bed;
    }
  }
  return null;
}

export function localPointInBed(
  beds: readonly ResolvedBed[],
  bedId: string | null,
  global: Point
): Point | null {
  if (bedId === null) return null;
  const bed = findBedAtPoint(beds, global);
  return bed?.id === bedId ? globalToBedLocal(bed, global) : null;
}
