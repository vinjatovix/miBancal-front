import type { CropGrowthStatus } from '../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../types/PlantInstance/plantPlacementTypes';

type OccupancyCrop = Pick<CropPlacementItem, 'growthStatus'>;

const SPACE_OCCUPYING_STATUSES: ReadonlySet<CropGrowthStatus> = new Set([
  'seeded',
  'planted',
  'growing',
  'harvested',
  'dead'
]);

export function occupiesBedSpace(crop: OccupancyCrop): boolean {
  return SPACE_OCCUPYING_STATUSES.has(crop.growthStatus);
}

export function spaceOccupyingCrops<T extends OccupancyCrop>(
  crops: readonly T[]
): readonly T[] {
  return crops.filter(occupiesBedSpace);
}
