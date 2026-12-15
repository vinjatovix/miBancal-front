import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';

export function expandToHoles(
  ids: Iterable<string>,
  crops: readonly CropPlacementItem[]
): Set<string> {
  const result = new Set<string>();
  const cropsById = new Map<string, CropPlacementItem>();
  const cropsByBedAndHole = new Map<string, CropPlacementItem[]>();

  for (const crop of crops) {
    cropsById.set(crop.id, crop);
    if (crop.holeId) {
      const key = `${crop.bedId}::${crop.holeId}`;
      const list = cropsByBedAndHole.get(key) ?? [];
      list.push(crop);
      cropsByBedAndHole.set(key, list);
    }
  }

  for (const id of ids) {
    const crop = cropsById.get(id);
    if (!crop?.holeId) {
      result.add(id);
      continue;
    }
    const key = `${crop.bedId}::${crop.holeId}`;
    const siblings = cropsByBedAndHole.get(key) ?? [crop];
    for (const sibling of siblings) {
      result.add(sibling.id);
    }
  }

  return result;
}

export function toggleHole(
  selected: ReadonlySet<string>,
  id: string,
  crops: readonly CropPlacementItem[]
): Set<string> {
  const targetCrop = crops.find((c) => c.id === id);
  if (!targetCrop?.holeId) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  }

  const holeCrops = crops.filter(
    (c) => c.bedId === targetCrop.bedId && c.holeId === targetCrop.holeId
  );
  const holeCropIds = holeCrops.map((c) => c.id);
  const isSelected = selected.has(id);

  const next = new Set(selected);
  if (isSelected) {
    for (const cropId of holeCropIds) {
      next.delete(cropId);
    }
  } else {
    for (const cropId of holeCropIds) {
      next.add(cropId);
    }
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
  bedsById: ReadonlyMap<string, { readonly bedType?: string }>
): ActiveHoleSelection | null {
  if (selectedCrops.length === 0) return null;
  const first = selectedCrops[0];
  if (!first.holeId) return null;
  const bed = bedsById.get(first.bedId);
  if (bed?.bedType !== 'seedbed') return null;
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
