import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type {
  BatchCreateCropItem,
  BatchCropMoveInput
} from './layoutPlantingOperations';

export interface SavePayload {
  readonly affectedBedIds: ReadonlySet<string>;
  readonly creationsByBed: ReadonlyMap<string, readonly BatchCreateCropItem[]>;
  readonly movesByBed: ReadonlyMap<string, readonly BatchCropMoveInput[]>;
  readonly deletionsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
}

function appendToBed<T>(
  itemsByBed: Map<string, T[]>,
  bedId: string,
  item: T
): void {
  const items = itemsByBed.get(bedId);
  if (items) items.push(item);
  else itemsByBed.set(bedId, [item]);
}

export function buildSavePayload(
  created: readonly CropPlacementItem[],
  moved: ReadonlyMap<string, Coordinates>,
  deleted: ReadonlySet<string>,
  serverById: ReadonlyMap<string, CropPlacementItem>
): SavePayload {
  const creationsByBed = new Map<string, BatchCreateCropItem[]>();
  for (const crop of created) {
    appendToBed(creationsByBed, crop.bedId, {
      id: crop.id,
      plantId: crop.plantId,
      position: crop.position
    });
  }

  const movesByBed = new Map<string, BatchCropMoveInput[]>();
  for (const [id, position] of moved) {
    const crop = serverById.get(id);
    if (crop) {
      appendToBed(movesByBed, crop.bedId, {
        id,
        version: crop.version,
        position
      });
    }
  }

  const deletionsByBed = new Map<string, CropPlacementItem[]>();
  for (const id of deleted) {
    const crop = serverById.get(id);
    if (crop) appendToBed(deletionsByBed, crop.bedId, crop);
  }

  const affectedBedIds = new Set([
    ...creationsByBed.keys(),
    ...movesByBed.keys(),
    ...deletionsByBed.keys()
  ]);

  return { affectedBedIds, creationsByBed, movesByBed, deletionsByBed };
}
