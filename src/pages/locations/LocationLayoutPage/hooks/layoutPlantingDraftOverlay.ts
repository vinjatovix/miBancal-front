import type {
  Coordinates,
  CropGrowthStatus
} from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  CropRemovals
} from '../../../../types/PlantInstance/plantPlacementTypes';

export type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;

export interface PlantingDraftOverlay {
  readonly created: readonly CropPlacementItem[];
  readonly moved: ReadonlyMap<string, Coordinates>;
  readonly removals: CropRemovals;
  readonly statusChanges: ReadonlyMap<string, CropGrowthStatus>;
}

function overlayServerCrop(
  crop: CropPlacementItem,
  position: Coordinates | undefined,
  growthStatus: CropGrowthStatus | undefined
): CropPlacementItem {
  if (!position && !growthStatus) return crop;
  return {
    ...crop,
    ...(position && { position, hasMoved: true }),
    ...(growthStatus && { growthStatus, hasStatusChange: true })
  };
}

export function buildEffectiveCropsByBed(
  cropsByBed: CropsByBed,
  serverById: ReadonlyMap<string, CropPlacementItem>,
  overlay: PlantingDraftOverlay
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
  for (const crop of overlay.created) {
    if (serverById.has(crop.id)) continue;
    const list = map.get(crop.bedId);
    if (list) list.push(crop);
    else map.set(crop.bedId, [crop]);
  }
  return map;
}
