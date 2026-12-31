import type { CropPlacementItem } from '../../types/PlantInstance/plantPlacementTypes';
import { cropEnteredAt } from './cropEnteredAt';
import { isLivingGrowthStatus } from './cropGrowthStatus';

export type PlannableCrop = Pick<
  CropPlacementItem,
  'growthStatus' | 'enteredAt' | 'sownAt' | 'boughtSeedling'
>;

function entryDayOf({
  enteredAt,
  sownAt,
  boughtSeedling
}: PlannableCrop): string | undefined {
  if (enteredAt !== undefined || sownAt === undefined) return enteredAt;
  return cropEnteredAt({ sownAt, boughtSeedling });
}

export function plannedDayOf(
  crop: PlannableCrop,
  today: string
): string | null {
  if (!isLivingGrowthStatus(crop.growthStatus)) return null;
  const entryDay = entryDayOf(crop);
  return entryDay !== undefined && entryDay > today ? entryDay : null;
}

export function plannedHoleDayOf(
  seeds: readonly PlannableCrop[],
  today: string
): string | null {
  const days = seeds.flatMap((seed) => plannedDayOf(seed, today) ?? []);
  if (days.length < seeds.length) return null;
  return days.reduce<string | null>(
    (closest, day) => (closest === null || day < closest ? day : closest),
    null
  );
}
