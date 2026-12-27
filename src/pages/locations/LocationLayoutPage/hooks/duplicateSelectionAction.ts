import { groupsByHole } from '../../../../shared/utils/sowingHole/holeSelection';
import type {
  CropPlacementItem,
  LayoutCreateInput,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { computeHoleDuplicates } from './holeDuplicatePlacements';
import { computeDuplicatePlacements } from './layoutDuplicatePlacements';

function duplicatesInBed(
  targets: readonly CropPlacementItem[],
  bed: PlantingBed,
  existing: readonly CropPlacementItem[],
  deletedLotIds: ReadonlySet<string> | undefined
): readonly LayoutCreateInput[] {
  if (!groupsByHole(bed)) {
    return computeDuplicatePlacements(targets, bed, existing, deletedLotIds);
  }
  const holeTargets = targets.filter((crop) => Boolean(crop.holeId));
  const looseTargets = targets.filter((crop) => !crop.holeId);
  return [
    ...(holeTargets.length > 0
      ? computeHoleDuplicates(holeTargets, bed, existing, deletedLotIds)
      : []),
    ...(looseTargets.length > 0
      ? computeDuplicatePlacements(looseTargets, bed, existing, deletedLotIds)
      : [])
  ];
}

interface DuplicateSelectedCropsOptions {
  readonly selectedCropIds: ReadonlySet<string>;
  readonly activeCrops: readonly CropPlacementItem[];
  readonly beds: readonly PlantingBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly addCrops: (
    placements: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly deletedLotIds?: ReadonlySet<string>;
}

export function duplicateSelectedCropsAction({
  selectedCropIds,
  activeCrops,
  beds,
  cropsByBed,
  addCrops,
  deletedLotIds
}: DuplicateSelectedCropsOptions): readonly string[] {
  if (selectedCropIds.size === 0) return [];
  const targetCrops = activeCrops.filter((c) => selectedCropIds.has(c.id));
  if (targetCrops.length === 0) return [];
  const affectedBeds = new Set(targetCrops.map((c) => c.bedId));
  const newIds: string[] = [];
  for (const bedId of affectedBeds) {
    const bed = beds.find((b) => b.id === bedId);
    if (!bed) continue;
    const bedTargets = targetCrops.filter((c) => c.bedId === bedId);
    const existing = cropsByBed.get(bedId) ?? [];
    const placements = duplicatesInBed(
      bedTargets,
      bed,
      existing,
      deletedLotIds
    );
    newIds.push(...addCrops(placements));
  }
  return newIds;
}
