import type { CropGrowthStatus } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { isKnownGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import type { CropStatusChange } from './layoutPlantingDraftPayload';

export type StatusChanges = ReadonlyMap<string, CropStatusChange>;

export interface CropStatusUpdate {
  readonly id: string;
  readonly status: CropGrowthStatus;
}

export function applyStatusChange(
  statusChanges: StatusChanges,
  id: string,
  status: CropGrowthStatus,
  server: CropPlacementItem | undefined
): StatusChanges {
  if (!server || !isKnownGrowthStatus(server.growthStatus)) {
    return statusChanges;
  }
  const next = new Map(statusChanges);
  if (status === server.growthStatus) {
    return next.delete(id) ? next : statusChanges;
  }
  return next.set(id, { from: server.growthStatus, to: status });
}

export function applyStatusChanges(
  statusChanges: StatusChanges,
  updates: readonly CropStatusUpdate[],
  serverById: ReadonlyMap<string, CropPlacementItem>
): StatusChanges {
  return updates.reduce(
    (current, { id, status }) =>
      applyStatusChange(current, id, status, serverById.get(id)),
    statusChanges
  );
}

export function applyCreatedStatuses(
  created: readonly CropPlacementItem[],
  updates: readonly CropStatusUpdate[]
): readonly CropPlacementItem[] {
  const statusById = new Map(updates.map(({ id, status }) => [id, status]));
  if (!created.some((crop) => statusById.has(crop.id))) return created;
  return created.map((crop) => {
    const growthStatus = statusById.get(crop.id);
    return growthStatus ? { ...crop, growthStatus } : crop;
  });
}

export function restoreStatusChanges(
  statusChanges: StatusChanges,
  snapshots: readonly CropPlacementItem[],
  serverById: ReadonlyMap<string, CropPlacementItem>
): StatusChanges {
  return snapshots.reduce(
    (current, { id, growthStatus }) =>
      isKnownGrowthStatus(growthStatus)
        ? applyStatusChange(current, id, growthStatus, serverById.get(id))
        : current,
    statusChanges
  );
}

export function withoutStatusChanges(
  statusChanges: StatusChanges,
  ids: Iterable<string>
): StatusChanges {
  const next = new Map(statusChanges);
  let changed = false;
  for (const id of ids) changed = next.delete(id) || changed;
  return changed ? next : statusChanges;
}
