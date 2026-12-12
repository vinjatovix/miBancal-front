import type { BedType } from '../../../types/Bed/Bed';
import type { LayoutCrop } from '../../../types/Location/LocationLayout';
import type {
  BatchPlacePlantInstanceItem,
  CropGrowthStatus
} from '../../../types/PlantInstance/PlantInstance';
import { plantingRulesFor } from '../bedPlantingRules';

const LIVING_STATUSES: ReadonlySet<CropGrowthStatus> =
  new Set<CropGrowthStatus>(['seeded', 'planted', 'growing']);

function isLiving(crop: LayoutCrop): boolean {
  return LIVING_STATUSES.has(crop.growthStatus);
}

export function hasLivingCrops(crops: readonly LayoutCrop[]): boolean {
  return crops.some(isLiving);
}

export function livingCropItems(
  crops: readonly LayoutCrop[],
  bedType: BedType | null | undefined,
  today: string
): readonly BatchPlacePlantInstanceItem[] {
  const { initialGrowthStatus } = plantingRulesFor(bedType);
  return crops.filter(isLiving).map((crop) => ({
    id: crypto.randomUUID(),
    plantId: crop.plantId,
    ...(crop.position ? { position: crop.position } : {}),
    growthStatus: initialGrowthStatus,
    sownAt: today
  }));
}
