import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

export type MovedPositions = ReadonlyMap<string, Coordinates>;

function isSamePosition(a: Coordinates, b: Coordinates): boolean {
  return a.x === b.x && a.y === b.y;
}

export function restoreMovedPositions(
  moved: MovedPositions,
  snapshots: readonly CropPlacementItem[],
  serverById: ReadonlyMap<string, CropPlacementItem>
): MovedPositions {
  const next = new Map(moved);
  for (const crop of snapshots) {
    const server = serverById.get(crop.id);
    if (crop.isNew || !server) continue;
    if (isSamePosition(server.position, crop.position)) next.delete(crop.id);
    else next.set(crop.id, crop.position);
  }
  return next;
}
