import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  PlantingBed
} from '../../../types/PlantInstance/plantPlacementTypes';
import { occupiesSamePosition } from '../bedPlantingRules';
import {
  isLocalDiscInBed,
  isLocalPointInBed
} from '../bedShape/bedShapeGeometry';
import { spaceOccupyingCrops } from '../cropSpaceOccupancy';
import { placeHoleSeeds } from './holeLayout';
import { HOLE_MARK_RADIUS_CM } from './holeMarks';

export const HOLE_SOWING_STATUSES = {
  free: 'free',
  collision: 'collision',
  outOfBounds: 'out-of-bounds'
} as const;

export type HoleSowingStatus =
  (typeof HOLE_SOWING_STATUSES)[keyof typeof HOLE_SOWING_STATUSES];

export interface HoleSowingEvaluation {
  readonly status: HoleSowingStatus;
  readonly positions: readonly Coordinates[];
}

const NO_POSITIONS: readonly Coordinates[] = [];

export function evaluateHoleSowing(
  bed: PlantingBed,
  center: Coordinates,
  seedCount: number,
  crops: readonly CropPlacementItem[]
): HoleSowingEvaluation {
  if (!isLocalDiscInBed(bed, center, HOLE_MARK_RADIUS_CM)) {
    return {
      status: HOLE_SOWING_STATUSES.outOfBounds,
      positions: NO_POSITIONS
    };
  }
  const occupying = spaceOccupyingCrops(crops);
  const isFree = (point: Coordinates): boolean =>
    isLocalPointInBed(bed, point) &&
    !occupying.some((crop) => occupiesSamePosition(crop.position, point));
  const positions = placeHoleSeeds(center, seedCount, isFree);
  if (!positions)
    return { status: HOLE_SOWING_STATUSES.collision, positions: NO_POSITIONS };
  return { status: HOLE_SOWING_STATUSES.free, positions };
}
