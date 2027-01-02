import { isFinalGrowthStatus } from './cropGrowthStatus';
import { plannedDayOf, type PlannableCrop } from './plannedCrop';

export const CROP_PRESENCES = {
  planted: 'planted',
  planned: 'planned',
  toRemove: 'toRemove'
} as const;

export type CropPresence = (typeof CROP_PRESENCES)[keyof typeof CROP_PRESENCES];

export function cropPresenceOf(
  crop: PlannableCrop,
  today: string
): CropPresence {
  if (isFinalGrowthStatus(crop.growthStatus)) return CROP_PRESENCES.toRemove;
  return plannedDayOf(crop, today) === null
    ? CROP_PRESENCES.planted
    : CROP_PRESENCES.planned;
}

export function sharedPresenceOf(
  crops: readonly PlannableCrop[],
  today: string
): CropPresence {
  const presences = new Set(crops.map((crop) => cropPresenceOf(crop, today)));
  if (presences.has(CROP_PRESENCES.planted)) return CROP_PRESENCES.planted;
  return presences.has(CROP_PRESENCES.planned)
    ? CROP_PRESENCES.planned
    : CROP_PRESENCES.toRemove;
}
