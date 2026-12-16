import type { DraftPlacement } from '../../../../components/beds/layout/utils/layoutTypes';
import type { BedPosition } from '../../../../types/Location/LocationLayout';

export const PLACEMENT_TOLERANCE_CM = 1e-6;

export function normalizeRotation(rotation: number): number {
  return ((Math.round(rotation) % 360) + 360) % 360;
}

export function samePosition(
  a: BedPosition | null,
  b: BedPosition | null
): boolean {
  if (a === null || b === null) return a === b;
  return (
    Math.abs(a.x - b.x) <= PLACEMENT_TOLERANCE_CM &&
    Math.abs(a.y - b.y) <= PLACEMENT_TOLERANCE_CM
  );
}

export function samePlacement(a: DraftPlacement, b: DraftPlacement): boolean {
  return (
    samePosition(a.position, b.position) &&
    normalizeRotation(a.rotation) === normalizeRotation(b.rotation)
  );
}
