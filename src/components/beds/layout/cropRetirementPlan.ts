import type {
  CropRetirement,
  PlantingBed,
  UnplacedCrop
} from '../../../types/PlantInstance/plantPlacementTypes';
import { entersAfter, latestEntry } from '../../../shared/utils/cropEntryDay';
import { isPlacedCrop } from '../../../shared/utils/placedCrop';
import { groupsByHole } from '../../../shared/utils/sowingHole/holeSelection';

export type CropRetirementReason = CropRetirement['reason'];

export interface CropRetirementPlan {
  readonly kind: 'endOfCycle';
  readonly retirable: readonly UnplacedCrop[];
  readonly unsaved: readonly UnplacedCrop[];
  readonly futureEntry: readonly UnplacedCrop[];
  readonly canRetire: boolean;
  readonly minEndDay: string | null;
  readonly maxEndDay: string;
  readonly proposedReason: CropRetirementReason | null;
  readonly toRemove: readonly UnplacedCrop[];
  readonly keepSelected: ReadonlySet<string>;
}

export interface SeedThinningPlan {
  readonly kind: 'thinning';
  readonly toRemove: readonly [UnplacedCrop];
  readonly keepSelected: ReadonlySet<string>;
}

export type CropRemovalPlan = CropRetirementPlan | SeedThinningPlan;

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

function isRetirable(crop: UnplacedCrop, today: string): boolean {
  return !crop.isNew && crop.enteredAt !== undefined && crop.enteredAt <= today;
}

function sharedReason(
  crops: readonly UnplacedCrop[]
): CropRetirementReason | null {
  if (crops.length === 0) return null;
  return (
    RETIREMENT_REASONS.find((reason) =>
      crops.every((crop) => crop.growthStatus === reason)
    ) ?? null
  );
}

function collectCropOrHole(
  crop: UnplacedCrop,
  allCrops: readonly UnplacedCrop[],
  bedsById: ReadonlyMap<string, PlantingBed>
): readonly UnplacedCrop[] {
  const bed = bedsById.get(crop.bedId);
  if (isPlacedCrop(crop) && groupsByHole(bed) && crop.holeId) {
    return allCrops.filter(
      (c) => c.bedId === crop.bedId && c.holeId === crop.holeId
    );
  }
  return [crop];
}

export function expandHolesInSeedbeds(
  selected: readonly UnplacedCrop[],
  allCrops?: readonly UnplacedCrop[],
  bedsById?: ReadonlyMap<string, PlantingBed>
): readonly UnplacedCrop[] {
  if (!allCrops || !bedsById) return selected;

  const result: UnplacedCrop[] = [];
  const visitedIds = new Set<string>();

  for (const crop of selected) {
    const items = collectCropOrHole(crop, allCrops, bedsById);
    for (const item of items) {
      if (!visitedIds.has(item.id)) {
        visitedIds.add(item.id);
        result.push(item);
      }
    }
  }

  return result;
}

export function planCropRetirement(
  selected: readonly UnplacedCrop[],
  today: string,
  allCrops?: readonly UnplacedCrop[],
  bedsById?: ReadonlyMap<string, PlantingBed>
): CropRetirementPlan {
  const effectiveSelected = expandHolesInSeedbeds(selected, allCrops, bedsById);
  const retirable = effectiveSelected.filter((crop) =>
    isRetirable(crop, today)
  );
  const unsaved = effectiveSelected.filter((crop) => crop.isNew);
  const futureEntry = effectiveSelected.filter((crop) =>
    entersAfter(crop, today)
  );
  return {
    kind: 'endOfCycle',
    retirable,
    unsaved,
    futureEntry,
    canRetire: retirable.length > 0,
    minEndDay: latestEntry(retirable),
    maxEndDay: today,
    proposedReason: sharedReason(effectiveSelected),
    toRemove: [...retirable, ...unsaved],
    keepSelected: new Set(futureEntry.map((crop) => crop.id))
  };
}

export function planSeedThinning(seed: UnplacedCrop): SeedThinningPlan {
  return { kind: 'thinning', toRemove: [seed], keepSelected: new Set() };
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
