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
  const [{ bedId }] = targetCrops;
  const bed = beds.find(({ id }) => id === bedId);
  if (!bed) return [];
  const existing = cropsByBed.get(bedId) ?? [];
  return addCrops(duplicatesInBed(targetCrops, bed, existing, deletedLotIds));
}
