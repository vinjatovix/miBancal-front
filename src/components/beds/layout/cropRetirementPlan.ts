import type {
  CropPlacementItem,
  CropRetirement
} from '../../../types/PlantInstance/plantPlacementTypes';

export type CropRetirementReason = CropRetirement['reason'];

export interface CropRetirementPlan {
  readonly retirable: readonly CropPlacementItem[];
  readonly unsaved: readonly CropPlacementItem[];
  readonly futureEntry: readonly CropPlacementItem[];
  readonly canRetire: boolean;
  readonly minEndDay: string | null;
  readonly maxEndDay: string;
  readonly proposedReason: CropRetirementReason | null;
  readonly toRemove: readonly CropPlacementItem[];
  readonly keepSelected: ReadonlySet<string>;
}

export interface CropRetirementInput {
  readonly reason: CropRetirementReason | null;
  readonly endedAt: string;
}

export interface CropRetirementErrors {
  readonly reason?: 'required';
  readonly endedAt?: 'outOfRange';
}

export type CropRetirementValidation =
  | { readonly ok: true; readonly retirement: CropRetirement }
  | { readonly ok: false; readonly errors: CropRetirementErrors };

const RETIREMENT_REASONS: readonly CropRetirementReason[] = [
  'harvested',
  'dead'
];

function isRetirable(crop: CropPlacementItem, today: string): boolean {
  return !crop.isNew && crop.enteredAt !== undefined && crop.enteredAt <= today;
}

function entersAfter(crop: CropPlacementItem, today: string): boolean {
  return !crop.isNew && crop.enteredAt !== undefined && crop.enteredAt > today;
}

function latestEntry(crops: readonly CropPlacementItem[]): string | null {
  return crops.reduce<string | null>((latest, { enteredAt }) => {
    if (enteredAt === undefined) return latest;
    return latest === null || enteredAt > latest ? enteredAt : latest;
  }, null);
}

function sharedReason(
  crops: readonly CropPlacementItem[]
): CropRetirementReason | null {
  if (crops.length === 0) return null;
  return (
    RETIREMENT_REASONS.find((reason) =>
      crops.every((crop) => crop.growthStatus === reason)
    ) ?? null
  );
}

export function planCropRetirement(
  selected: readonly CropPlacementItem[],
  today: string
): CropRetirementPlan {
  const retirable = selected.filter((crop) => isRetirable(crop, today));
  const unsaved = selected.filter((crop) => crop.isNew);
  const futureEntry = selected.filter((crop) => entersAfter(crop, today));
  return {
    retirable,
    unsaved,
    futureEntry,
    canRetire: retirable.length > 0,
    minEndDay: latestEntry(retirable),
    maxEndDay: today,
    proposedReason: sharedReason(selected),
    toRemove: [...retirable, ...unsaved],
    keepSelected: new Set(futureEntry.map((crop) => crop.id))
  };
}

function isEndDayInRange(endedAt: string, plan: CropRetirementPlan): boolean {
  return (
    plan.minEndDay !== null &&
    endedAt >= plan.minEndDay &&
    endedAt <= plan.maxEndDay
  );
}

export function validateCropRetirement(
  { reason, endedAt }: CropRetirementInput,
  plan: CropRetirementPlan
): CropRetirementValidation {
  const isDayValid = isEndDayInRange(endedAt, plan);
  if (reason !== null && isDayValid) {
    return { ok: true, retirement: { reason, endedAt } };
  }
  return {
    ok: false,
    errors: {
      ...(reason === null && { reason: 'required' }),
      ...(!isDayValid && { endedAt: 'outOfRange' })
    }
  };
}
