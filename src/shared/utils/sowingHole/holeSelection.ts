import { SEEDBED_TYPE } from '../../../types/Bed/Bed';
import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';

export interface HoleGroupingBed {
  readonly bedType?: string;
}

export type HoleGroupingBeds = ReadonlyMap<string, HoleGroupingBed>;

export function groupsByHole(bed: HoleGroupingBed | undefined): boolean {
  return bed?.bedType === SEEDBED_TYPE;
}

function groupedHoleId(
  crop: CropPlacementItem | undefined,
  bedsById: HoleGroupingBeds
): string | undefined {
  if (!crop?.holeId) return undefined;
  return groupsByHole(bedsById.get(crop.bedId)) ? crop.holeId : undefined;
}

function holeKey(crop: CropPlacementItem): string {
  return `${crop.bedId}::${crop.holeId}`;
}

export function expandToHoles(
  ids: Iterable<string>,
  crops: readonly CropPlacementItem[],
  bedsById: HoleGroupingBeds
): Set<string> {
  const result = new Set<string>();
  const cropsById = new Map<string, CropPlacementItem>();
  const cropsByBedAndHole = new Map<string, CropPlacementItem[]>();

  for (const crop of crops) {
    cropsById.set(crop.id, crop);
    if (groupedHoleId(crop, bedsById)) {
      const key = holeKey(crop);
      const list = cropsByBedAndHole.get(key) ?? [];
      list.push(crop);
      cropsByBedAndHole.set(key, list);
    }
  }

  for (const id of ids) {
    const crop = cropsById.get(id);
    if (!crop || !groupedHoleId(crop, bedsById)) {
      result.add(id);
      continue;
    }
    const siblings = cropsByBedAndHole.get(holeKey(crop)) ?? [crop];
    for (const sibling of siblings) {
      result.add(sibling.id);
    }
  }

  return result;
}

export function toggleHole(
  selected: ReadonlySet<string>,
  id: string,
  crops: readonly CropPlacementItem[],
  bedsById: HoleGroupingBeds
): Set<string> {
  const targetCrop = crops.find((c) => c.id === id);
  if (!targetCrop || !groupedHoleId(targetCrop, bedsById)) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  }

  const holeCropIds = crops
    .filter(
      (c) => c.bedId === targetCrop.bedId && c.holeId === targetCrop.holeId
    )
    .map((c) => c.id);
  const isSelected = selected.has(id);

  const next = new Set(selected);
  for (const cropId of holeCropIds) {
    if (isSelected) next.delete(cropId);
    else next.add(cropId);
  }

  return next;
}

export interface ActiveHoleSelection {
  readonly holeId: string;
  readonly bedId: string;
  readonly crops: readonly CropPlacementItem[];
}

export function resolveHoleSelection(
  selectedCrops: readonly CropPlacementItem[],
  bedsById: HoleGroupingBeds
): ActiveHoleSelection | null {
  if (selectedCrops.length === 0) return null;
  const first = selectedCrops[0];
  if (!first.holeId) return null;
  if (!groupsByHole(bedsById.get(first.bedId))) return null;
  const isSameHole = selectedCrops.every(
    (c) => c.bedId === first.bedId && c.holeId === first.holeId
  );
  if (!isSameHole) return null;
  return {
    holeId: first.holeId,
    bedId: first.bedId,
    crops: selectedCrops
  };
}
