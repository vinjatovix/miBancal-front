import { CROP_END_REASONS } from '../../../types/PlantInstance/PlantInstance';
import type {
  ConfirmedCropRemoval,
  CropRetirement,
  PlantingBed,
  UnplacedCrop
} from '../../../types/PlantInstance/plantPlacementTypes';
import { entersAfter, latestEntry } from '../../../shared/utils/cropEntryDay';
import { isPlacedCrop } from '../../../shared/utils/placedCrop';
import { groupsByHole } from '../../../shared/utils/sowingHole/holeSelection';

export const CROP_REMOVAL_PLANS = {
  endOfCycle: 'endOfCycle',
  thinning: 'thinning'
} as const;

export const REMOVAL_ERRORS = {
  required: 'required',
  outOfRange: 'outOfRange'
} as const;

export type CropRetirementReason = CropRetirement['reason'];
export type ConfirmedRemovalReason = ConfirmedCropRemoval['reason'];

export interface EndDayLimits {
  readonly minEndDay: string | null;
  readonly maxEndDay: string;
}

export interface CropRetirementPlan extends EndDayLimits {
  readonly kind: typeof CROP_REMOVAL_PLANS.endOfCycle;
  readonly retirable: readonly UnplacedCrop[];
  readonly unsaved: readonly UnplacedCrop[];
  readonly futureEntry: readonly UnplacedCrop[];
  readonly canRetire: boolean;
  readonly canThin: boolean;
  readonly proposedReason: CropRetirementReason | null;
  readonly toRemove: readonly UnplacedCrop[];
  readonly keepSelected: ReadonlySet<string>;
}

export interface SeedThinningPlan extends EndDayLimits {
  readonly kind: typeof CROP_REMOVAL_PLANS.thinning;
  readonly toRemove: readonly [UnplacedCrop];
  readonly canThin: boolean;
  readonly keepSelected: ReadonlySet<string>;
}

export type CropRemovalPlan = CropRetirementPlan | SeedThinningPlan;

export interface CropRetirementInput {
  readonly reason: ConfirmedRemovalReason | null;
  readonly endedAt: string;
}

export interface CropRetirementErrors {
  readonly reason?: typeof REMOVAL_ERRORS.required;
  readonly endedAt?: typeof REMOVAL_ERRORS.outOfRange;
}

export type CropRetirementValidation =
  | { readonly ok: true; readonly retirement: ConfirmedCropRemoval }
  | { readonly ok: false; readonly errors: CropRetirementErrors };

const RETIREMENT_REASONS: readonly CropRetirementReason[] = [
  CROP_END_REASONS.harvested,
  CROP_END_REASONS.dead
];

const NO_BEDS: ReadonlyMap<string, PlantingBed> = new Map();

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

function isSeedOfHole(
  crop: UnplacedCrop,
  bedsById: ReadonlyMap<string, PlantingBed>
): boolean {
  return (
    isPlacedCrop(crop) &&
    crop.holeId !== undefined &&
    groupsByHole(bedsById.get(crop.bedId))
  );
}

function collectCropOrHole(
  crop: UnplacedCrop,
  allCrops: readonly UnplacedCrop[],
  bedsById: ReadonlyMap<string, PlantingBed>
): readonly UnplacedCrop[] {
  if (isSeedOfHole(crop, bedsById)) {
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
  bedsById: ReadonlyMap<string, PlantingBed> = NO_BEDS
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
    kind: CROP_REMOVAL_PLANS.endOfCycle,
    retirable,
    unsaved,
    futureEntry,
    canRetire: retirable.length > 0,
    canThin: !effectiveSelected.some((crop) => isSeedOfHole(crop, bedsById)),
    minEndDay: latestEntry(retirable),
    maxEndDay: today,
    proposedReason: sharedReason(effectiveSelected),
    toRemove: [...retirable, ...unsaved],
    keepSelected: new Set(futureEntry.map((crop) => crop.id))
  };
}

export function planSeedThinning(
  seed: UnplacedCrop,
  today: string
): SeedThinningPlan {
  return {
    kind: CROP_REMOVAL_PLANS.thinning,
    toRemove: [seed],
    canThin: isRetirable(seed, today),
    minEndDay: latestEntry([seed]),
    maxEndDay: today,
    keepSelected: new Set()
  };
}

function isEndDayInRange(
  endedAt: string,
  { minEndDay, maxEndDay }: EndDayLimits
): boolean {
  return minEndDay !== null && endedAt >= minEndDay && endedAt <= maxEndDay;
}

function needsEndDay(
  reason: ConfirmedRemovalReason
): reason is CropRetirementReason {
  return reason !== CROP_END_REASONS.notGerminated;
}

export function validateCropRetirement(
  { reason, endedAt }: CropRetirementInput,
  limits: EndDayLimits
): CropRetirementValidation {
  if (reason !== null && !needsEndDay(reason)) {
    return { ok: true, retirement: { reason } };
  }
  const isDayValid = isEndDayInRange(endedAt, limits);
  if (reason !== null && isDayValid) {
    return { ok: true, retirement: { reason, endedAt } };
  }
  return {
    ok: false,
    errors: {
      ...(reason === null && { reason: REMOVAL_ERRORS.required }),
      ...(!isDayValid && { endedAt: REMOVAL_ERRORS.outOfRange })
    }
  };
}
