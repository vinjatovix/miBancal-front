import { isPlacedCrop } from '../../../../shared/utils/placedCrop';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';

export type MovedPositions = ReadonlyMap<string, Coordinates>;

export function isSamePosition(a: Coordinates, b: Coordinates): boolean {
  return a.x === b.x && a.y === b.y;
}

function isServerPosition(
  server: UnplacedCrop | undefined,
  position: Coordinates
): boolean {
  return (
    server !== undefined &&
    isPlacedCrop(server) &&
    isSamePosition(server.position, position)
  );
}

export function applyMoves(
  moved: MovedPositions,
  moves: ReadonlyMap<string, Coordinates>,
  createdIds: ReadonlySet<string>,
  serverById: ReadonlyMap<string, UnplacedCrop>
): MovedPositions {
  const next = new Map(moved);
  let changed = false;
  for (const [id, position] of moves) {
    if (createdIds.has(id)) continue;
    if (!isServerPosition(serverById.get(id), position)) {
      next.set(id, position);
      changed = true;
    } else if (next.delete(id)) {
      changed = true;
    }
  }
  return changed ? next : moved;
}

export function withoutMoves(
  moved: MovedPositions,
  ids: Iterable<string>
): MovedPositions {
  const next = new Map(moved);
  let changed = false;
  for (const id of ids) changed = next.delete(id) || changed;
  return changed ? next : moved;
}

export function restoreMovedPositions(
  moved: MovedPositions,
  snapshots: readonly UnplacedCrop[],
  serverById: ReadonlyMap<string, UnplacedCrop>
): MovedPositions {
  const next = new Map(moved);
  for (const crop of snapshots) {
    if (crop.isNew || !serverById.has(crop.id) || !isPlacedCrop(crop)) continue;
    if (isServerPosition(serverById.get(crop.id), crop.position)) {
      next.delete(crop.id);
    } else {
      next.set(crop.id, crop.position);
    }
  }
  return next;
}
