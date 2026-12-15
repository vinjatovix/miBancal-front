import type { BedPlacement } from '../../../../shared/utils/bedShape/bedShapeTypes';
import { bedAabb } from '../../../../shared/utils/bedShape/footprintOverlap';
import { unionAabb, type BoundingBox } from './layoutGeometry';

export function resolveFitBounds(
  selected: BedPlacement | null,
  placedBeds: readonly BedPlacement[]
): BoundingBox | null {
  if (selected !== null) return bedAabb(selected);
  if (placedBeds.length > 0) {
    return unionAabb(placedBeds.map((bed) => bedAabb(bed)));
  }
  return null;
}
