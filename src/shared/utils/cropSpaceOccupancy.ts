import type {
  CropGrowthStatusView,
  CropPlacementItem
} from '../../types/PlantInstance/plantPlacementTypes';

type OccupancyCrop = Pick<CropPlacementItem, 'growthStatus'>;

const SPACE_OCCUPYING_STATUSES: ReadonlySet<CropGrowthStatusView> = new Set([
  'seeded',
  'planted',
  'growing',
  'harvested',
  'dead',
  'unknown'
]);

export function occupiesBedSpace(crop: OccupancyCrop): boolean {
  return SPACE_OCCUPYING_STATUSES.has(crop.growthStatus);
}

export function spaceOccupyingCrops<T extends OccupancyCrop>(
  crops: readonly T[]
): readonly T[] {
  return crops.filter(occupiesBedSpace);
}
