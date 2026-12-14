import type { LayoutCrop } from '../../../types/Location/LocationLayout';
import type { CropGrowthStatus } from '../../../types/PlantInstance/PlantInstance';

const LIVING_STATUSES: ReadonlySet<CropGrowthStatus> =
  new Set<CropGrowthStatus>(['seeded', 'planted', 'growing']);

function isLiving(crop: LayoutCrop): boolean {
  return LIVING_STATUSES.has(crop.growthStatus);
}

export function hasLivingCrops(crops: readonly LayoutCrop[]): boolean {
  return crops.some(isLiving);
}
