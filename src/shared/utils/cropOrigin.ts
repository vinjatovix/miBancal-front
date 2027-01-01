import { SEEDBED_TYPE, type BedType } from '../../types/Bed/Bed';
import type {
  BoughtSeedling,
  CropGrowthStatus
} from '../../types/PlantInstance/PlantInstance';
import { plantingRulesFor } from './bedPlantingRules';

export const CROP_ORIGINS = {
  seed: 'seed',
  boughtSeedling: 'boughtSeedling',
  other: 'other'
} as const;

export type CropOrigin = (typeof CROP_ORIGINS)[keyof typeof CROP_ORIGINS];

const CONFIRMED_SOWING_STATUS: CropGrowthStatus = 'seeded';

interface CropOriginData {
  readonly sownHere?: boolean;
  readonly boughtSeedling?: BoughtSeedling | null;
}

export interface CropOriginValues {
  readonly sownHere?: true;
  readonly boughtSeedling?: BoughtSeedling;
}

export function cropOriginOf({
  sownHere,
  boughtSeedling
}: CropOriginData): CropOrigin {
  if (boughtSeedling) return CROP_ORIGINS.boughtSeedling;
  return sownHere ? CROP_ORIGINS.seed : CROP_ORIGINS.other;
}

export function proposedOrigin(bedType?: BedType | null): CropOrigin {
  return bedType === SEEDBED_TYPE ? CROP_ORIGINS.seed : CROP_ORIGINS.other;
}

export function effectiveOrigin(
  origin: CropOrigin,
  sownAt: string,
  today: string
): CropOrigin {
  const isSeedOfTheFuture = origin === CROP_ORIGINS.seed && sownAt > today;
  return isSeedOfTheFuture ? CROP_ORIGINS.other : origin;
}

export function initialStatusFor(
  bedType: BedType | null | undefined,
  { sownHere }: Pick<CropOriginData, 'sownHere'>
): CropGrowthStatus {
  return sownHere
    ? CONFIRMED_SOWING_STATUS
    : plantingRulesFor(bedType).initialGrowthStatus;
}

export function nurseryOf(written: string): string | undefined {
  return written.trim() || undefined;
}

export function originValuesOf(
  origin: CropOrigin,
  boughtSeedling: BoughtSeedling | null
): CropOriginValues {
  if (origin === CROP_ORIGINS.seed) return { sownHere: true };
  if (origin === CROP_ORIGINS.other || !boughtSeedling) return {};
  return { boughtSeedling };
}
