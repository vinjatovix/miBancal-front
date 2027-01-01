import type { CropDetails } from './cropDetailsTypes';

export const NURSERY_MAX_LENGTH = 100;

export const SOWING_LIMITS = {
  transplant: 'transplant',
  planted: 'planted',
  germinated: 'germinated',
  arrival: 'arrival'
} as const;

export type SowingLimit = (typeof SOWING_LIMITS)[keyof typeof SOWING_LIMITS];

export const PLANTING_LIMITS = {
  transplant: 'transplant',
  sown: 'sown'
} as const;

export type PlantingLimit =
  (typeof PLANTING_LIMITS)[keyof typeof PLANTING_LIMITS];

interface DatedLimit {
  readonly limit: SowingLimit;
  readonly day: string;
}

export interface LimitBreach<T, L> {
  readonly crop: T;
  readonly limit: L;
  readonly day: string;
}

function limitsOf(details: CropDetails): readonly DatedLimit[] {
  const days = [
    { limit: SOWING_LIMITS.transplant, day: details.firstTransplantAt },
    { limit: SOWING_LIMITS.planted, day: details.boughtSeedling?.plantedAt },
    { limit: SOWING_LIMITS.germinated, day: details.germinatedAt },
    { limit: SOWING_LIMITS.arrival, day: details.arrival?.arrivedAt }
  ];
  return days.flatMap(({ limit, day }) => (day ? [{ limit, day }] : []));
}

function earliestBrokenLimit(
  details: CropDetails,
  sownAt: string
): DatedLimit | null {
  return limitsOf(details)
    .filter(({ day }) => sownAt > day)
    .reduce<DatedLimit | null>(
      (earliest, limit) =>
        earliest === null || limit.day < earliest.day ? limit : earliest,
      null
    );
}

export function findSowingLimitBreach<
  T extends { readonly details: CropDetails }
>(crops: readonly T[], sownAt: string): LimitBreach<T, SowingLimit> | null {
  for (const crop of crops) {
    const broken = earliestBrokenLimit(crop.details, sownAt);
    if (broken) return { crop, ...broken };
  }
  return null;
}

export function findPlantingLimitBreach<
  T extends {
    readonly details: CropDetails;
    readonly isSowingDayCorrected: boolean;
  }
>(crops: readonly T[]): LimitBreach<T, PlantingLimit> | null {
  for (const crop of crops) {
    const { boughtSeedling, firstTransplantAt, sownAt } = crop.details;
    if (!boughtSeedling) continue;
    const { plantedAt } = boughtSeedling;
    if (firstTransplantAt && plantedAt > firstTransplantAt) {
      return {
        crop,
        limit: PLANTING_LIMITS.transplant,
        day: firstTransplantAt
      };
    }
    if (!crop.isSowingDayCorrected && plantedAt < sownAt) {
      return { crop, limit: PLANTING_LIMITS.sown, day: sownAt };
    }
  }
  return null;
}
