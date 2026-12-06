import type {
  Coordinates,
  CropGrowthStatus
} from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { isKnownGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import type {
  BatchCreateCropItem,
  BatchCropUpdateInput
} from './layoutPlantingOperations';

export interface CropStatusChange {
  readonly from: CropGrowthStatus;
  readonly to: CropGrowthStatus;
}

export interface SavePayload {
  readonly affectedBedIds: ReadonlySet<string>;
  readonly creationsByBed: ReadonlyMap<string, readonly BatchCreateCropItem[]>;
  readonly updatesByBed: ReadonlyMap<string, readonly BatchCropUpdateInput[]>;
  readonly deletionsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
}

const DEFAULT_CREATION_STATUS: CropGrowthStatus = 'planted';

function appendToBed<T>(
  itemsByBed: Map<string, T[]>,
  bedId: string,
  item: T
): void {
  const items = itemsByBed.get(bedId);
  if (items) items.push(item);
  else itemsByBed.set(bedId, [item]);
}

function isStatusChangeStillPending(
  change: CropStatusChange,
  server: CropPlacementItem | undefined
): boolean {
  return server?.growthStatus === change.from && change.to !== change.from;
}

export function deriveEffectiveStatusChanges(
  statusChanges: ReadonlyMap<string, CropStatusChange>,
  deleted: ReadonlySet<string>,
  serverById: ReadonlyMap<string, CropPlacementItem>
): ReadonlyMap<string, CropGrowthStatus> {
  const effective = new Map<string, CropGrowthStatus>();
  for (const [id, change] of statusChanges) {
    if (deleted.has(id)) continue;
    if (isStatusChangeStillPending(change, serverById.get(id))) {
      effective.set(id, change.to);
    }
  }
  return effective;
}

function groupCreations(
  created: readonly CropPlacementItem[]
): Map<string, BatchCreateCropItem[]> {
  const creationsByBed = new Map<string, BatchCreateCropItem[]>();
  for (const crop of created) {
    appendToBed(creationsByBed, crop.bedId, {
      id: crop.id,
      plantId: crop.plantId,
      position: crop.position,
      growthStatus: isKnownGrowthStatus(crop.growthStatus)
        ? crop.growthStatus
        : DEFAULT_CREATION_STATUS
    });
  }
  return creationsByBed;
}

function groupUpdates(
  moved: ReadonlyMap<string, Coordinates>,
  statusChanges: ReadonlyMap<string, CropGrowthStatus>,
  serverById: ReadonlyMap<string, CropPlacementItem>
): Map<string, BatchCropUpdateInput[]> {
  const updatesByBed = new Map<string, BatchCropUpdateInput[]>();
  const updatedIds = new Set([...moved.keys(), ...statusChanges.keys()]);
  for (const id of updatedIds) {
    const crop = serverById.get(id);
    if (!crop) continue;
    const position = moved.get(id);
    const growthStatus = statusChanges.get(id);
    appendToBed(updatesByBed, crop.bedId, {
      id,
      version: crop.version,
      ...(position && { position }),
      ...(growthStatus && { growthStatus })
    });
  }
  return updatesByBed;
}

export function buildSavePayload(
  created: readonly CropPlacementItem[],
  moved: ReadonlyMap<string, Coordinates>,
  deleted: ReadonlySet<string>,
  effectiveStatusChanges: ReadonlyMap<string, CropGrowthStatus>,
  serverById: ReadonlyMap<string, CropPlacementItem>
): SavePayload {
  const creationsByBed = groupCreations(created);
  const updatesByBed = groupUpdates(moved, effectiveStatusChanges, serverById);

  const deletionsByBed = new Map<string, CropPlacementItem[]>();
  for (const id of deleted) {
    const crop = serverById.get(id);
    if (crop) appendToBed(deletionsByBed, crop.bedId, crop);
  }

  const affectedBedIds = new Set([
    ...creationsByBed.keys(),
    ...updatesByBed.keys(),
    ...deletionsByBed.keys()
  ]);

  return { affectedBedIds, creationsByBed, updatesByBed, deletionsByBed };
}
