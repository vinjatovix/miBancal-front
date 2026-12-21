import type {
  Coordinates,
  CropGrowthStatus
} from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  CropRemovals,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';

export type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;
export type UnplacedByBed = ReadonlyMap<string, readonly UnplacedCrop[]>;

export interface PlantingDraftOverlay {
  readonly created: readonly CropPlacementItem[];
  readonly moved: ReadonlyMap<string, Coordinates>;
  readonly removals: CropRemovals;
  readonly statusChanges: ReadonlyMap<string, CropGrowthStatus>;
}

function overlayStatus<T extends UnplacedCrop>(
  crop: T,
  growthStatus: CropGrowthStatus | undefined
): T {
  return growthStatus ? { ...crop, growthStatus, hasStatusChange: true } : crop;
}

function overlayServerCrop(
  crop: CropPlacementItem,
  position: Coordinates | undefined,
  growthStatus: CropGrowthStatus | undefined
): CropPlacementItem {
  const status = overlayStatus(crop, growthStatus);
  return position ? { ...status, position, hasMoved: true } : status;
}

export function indexServerCrops(
  cropsByBed: CropsByBed,
  unplacedByBed: UnplacedByBed
): ReadonlyMap<string, UnplacedCrop> {
  const map = new Map<string, UnplacedCrop>();
  for (const crops of [...cropsByBed.values(), ...unplacedByBed.values()]) {
    for (const crop of crops) map.set(crop.id, crop);
  }
  return map;
}

function appendCrop(
  map: Map<string, CropPlacementItem[]>,
  crop: CropPlacementItem
): void {
  const list = map.get(crop.bedId);
  if (list) list.push(crop);
  else map.set(crop.bedId, [crop]);
}

function placedUnplacedCrops(
  unplacedByBed: UnplacedByBed,
  overlay: PlantingDraftOverlay
): readonly CropPlacementItem[] {
  return [...unplacedByBed.values()].flat().flatMap((crop) => {
    const position = overlay.moved.get(crop.id);
    if (!position || overlay.removals.has(crop.id)) return [];
    const status = overlay.statusChanges.get(crop.id);
    return [{ ...overlayStatus(crop, status), position, hasMoved: true }];
  });
}

export function buildEffectiveUnplacedByBed(
  unplacedByBed: UnplacedByBed,
  overlay: PlantingDraftOverlay
): UnplacedByBed {
  return new Map(
    [...unplacedByBed].map(([bedId, crops]) => [
      bedId,
      crops
        .filter(
          (crop) =>
            !overlay.moved.has(crop.id) && !overlay.removals.has(crop.id)
        )
        .map((crop) => overlayStatus(crop, overlay.statusChanges.get(crop.id)))
    ])
  );
}

export function buildEffectiveCropsByBed(
  cropsByBed: CropsByBed,
  serverById: ReadonlyMap<string, UnplacedCrop>,
  overlay: PlantingDraftOverlay,
  unplacedByBed: UnplacedByBed = new Map()
): CropsByBed {
  const map = new Map<string, CropPlacementItem[]>();
  for (const [bedId, crops] of cropsByBed) {
    map.set(
      bedId,
      crops
        .filter((crop) => !overlay.removals.has(crop.id))
        .map((crop) =>
          overlayServerCrop(
            crop,
            overlay.moved.get(crop.id),
            overlay.statusChanges.get(crop.id)
          )
        )
    );
  }
  for (const crop of placedUnplacedCrops(unplacedByBed, overlay)) {
    appendCrop(map, crop);
  }
  for (const crop of overlay.created) {
    if (!serverById.has(crop.id)) appendCrop(map, crop);
  }
  return map;
}
