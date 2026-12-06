import type { CropGrowthStatus } from '../../types/PlantInstance/PlantInstance';
import type { CropGrowthStatusView } from '../../types/PlantInstance/plantPlacementTypes';

export const CROP_GROWTH_STATUSES: readonly CropGrowthStatus[] = [
  'seeded',
  'planted',
  'growing',
  'harvested',
  'dead'
];

const LIVING_GROWTH_STATUSES: ReadonlySet<CropGrowthStatusView> = new Set([
  'seeded',
  'planted',
  'growing'
]);

const FINAL_GROWTH_STATUSES: ReadonlySet<CropGrowthStatusView> = new Set([
  'harvested',
  'dead'
]);

const KNOWN_GROWTH_STATUSES: ReadonlySet<string> = new Set(
  CROP_GROWTH_STATUSES
);

export function isKnownGrowthStatus(
  status: string
): status is CropGrowthStatus {
  return KNOWN_GROWTH_STATUSES.has(status);
}

export function toCropGrowthStatusView(value: string): CropGrowthStatusView {
  return isKnownGrowthStatus(value) ? value : 'unknown';
}

export function isLivingGrowthStatus(status: CropGrowthStatusView): boolean {
  return LIVING_GROWTH_STATUSES.has(status);
}

export function isFinalGrowthStatus(status: CropGrowthStatusView): boolean {
  return FINAL_GROWTH_STATUSES.has(status);
}
