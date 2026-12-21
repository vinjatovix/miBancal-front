import { isLivingGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import {
  entersAfter,
  latestEntry
} from '../../../../shared/utils/cropEntryDay';
import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';

export const TRANSPLANT_MAX_ITEMS = 1000;

export type TransplantCandidate = UnplacedCrop;

export interface TransplantExclusions {
  readonly notLiving: number;
  readonly entersLater: number;
}

export interface TransplantPlan {
  readonly items: readonly TransplantCandidate[];
  readonly sourceBedIds: ReadonlySet<string>;
  readonly selectionBedIds: ReadonlySet<string>;
  readonly excluded: TransplantExclusions;
  readonly minDay: string | null;
  readonly maxDay: string;
  readonly tooMany: boolean;
}

export type TransplantBlock = 'empty' | 'unsaved' | 'noCandidates';

function isCandidate(crop: UnplacedCrop, today: string): boolean {
  return (
    !crop.isNew &&
    isLivingGrowthStatus(crop.growthStatus) &&
    !entersAfter(crop, today)
  );
}

function scopeOf(
  actionCrops: readonly UnplacedCrop[],
  markedSeedIds: ReadonlySet<string>
): readonly UnplacedCrop[] {
  if (markedSeedIds.size === 0) return actionCrops;
  return actionCrops.filter((crop) => markedSeedIds.has(crop.id));
}

function countExclusions(
  crops: readonly UnplacedCrop[],
  today: string
): TransplantExclusions {
  const saved = crops.filter((crop) => !crop.isNew);
  const living = saved.filter((crop) =>
    isLivingGrowthStatus(crop.growthStatus)
  );
  return {
    notLiving: saved.length - living.length,
    entersLater: living.filter((crop) => entersAfter(crop, today)).length
  };
}

export function planTransplant(
  actionCrops: readonly UnplacedCrop[],
  markedSeedIds: ReadonlySet<string>,
  today: string
): TransplantPlan {
  const scope = scopeOf(actionCrops, markedSeedIds);
  const items = scope.filter((crop) => isCandidate(crop, today));
  return {
    items,
    sourceBedIds: new Set(items.map((crop) => crop.bedId)),
    selectionBedIds: new Set(actionCrops.map((crop) => crop.bedId)),
    excluded: countExclusions(scope, today),
    minDay: latestEntry(items),
    maxDay: today,
    tooMany: items.length > TRANSPLANT_MAX_ITEMS
  };
}

export function transplantBlock(
  selectedCount: number,
  plan: TransplantPlan,
  hasUnsavedChanges: boolean
): TransplantBlock | null {
  if (selectedCount === 0) return 'empty';
  if (hasUnsavedChanges) return 'unsaved';
  if (plan.items.length === 0) return 'noCandidates';
  return null;
}
