import type { CropDetails } from './cropDetailsTypes';

export const SOWING_LIMITS = {
  transplant: 'transplant',
  planted: 'planted',
  germinated: 'germinated'
} as const;

export type SowingLimit = (typeof SOWING_LIMITS)[keyof typeof SOWING_LIMITS];

interface DatedLimit {
  readonly limit: SowingLimit;
  readonly day: string;
}

export interface SowingLimitBreach<T> extends DatedLimit {
  readonly crop: T;
}

function limitsOf(details: CropDetails): readonly DatedLimit[] {
  const days = [
    { limit: SOWING_LIMITS.transplant, day: details.firstTransplantAt },
    { limit: SOWING_LIMITS.planted, day: details.plantedAt },
    { limit: SOWING_LIMITS.germinated, day: details.germinatedAt }
  ];
  return days.flatMap(({ limit, day }) =>
    day === null ? [] : [{ limit, day }]
  );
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
>(crops: readonly T[], sownAt: string): SowingLimitBreach<T> | null {
  for (const crop of crops) {
    const broken = earliestBrokenLimit(crop.details, sownAt);
    if (broken) return { crop, ...broken };
  }
  return null;
}
