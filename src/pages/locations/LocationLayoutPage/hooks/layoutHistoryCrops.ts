import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';

export function findCropById<T extends UnplacedCrop>(
  cropsByBed: ReadonlyMap<string, readonly T[]>,
  id: string
): T | null {
  for (const crops of cropsByBed.values()) {
    const found = crops.find((crop) => crop.id === id);
    if (found) return found;
  }
  return null;
}

export interface CropMoveRecord {
  readonly cropId: string;
  readonly from: Coordinates;
  readonly to: Coordinates;
}

export function cropMoveRecords(
  moves: readonly { readonly id: string; readonly position: Coordinates }[],
  findCrop: (id: string) => CropPlacementItem | null
): readonly CropMoveRecord[] {
  return moves.flatMap(({ id, position }) => {
    const current = findCrop(id);
    const isMove =
      current !== null &&
      (current.position.x !== position.x || current.position.y !== position.y);
    return isMove ? [{ cropId: id, from: current.position, to: position }] : [];
  });
}
