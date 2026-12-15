import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  CropRemoval
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { CropStatusUpdate } from './layoutPlantingDraftStatus';
import type { CropStatusTransition, EditAction } from './useLayoutEditHistory';

export interface RevertDraftOperations {
  readonly moveCrop: (id: string, position: Coordinates) => void;
  readonly removeCrops: (ids: readonly string[], removal?: CropRemoval) => void;
  readonly restoreCrops: (crops: readonly CropPlacementItem[]) => void;
  readonly setCropStatuses: (updates: readonly CropStatusUpdate[]) => void;
  readonly findCrop: (id: string) => CropPlacementItem | null;
}

export function toStatusUpdates(
  changes: readonly CropStatusTransition[],
  side: 'from' | 'to'
): readonly CropStatusUpdate[] {
  return changes.map((change) => ({ id: change.cropId, status: change[side] }));
}

export function revertEditAction(
  action: EditAction,
  ops: RevertDraftOperations
): (() => void) | void {
  if (action.type === 'move-crop') {
    ops.moveCrop(action.cropId, action.from);
    return () => ops.moveCrop(action.cropId, action.to);
  }
  if (action.type === 'move-crops') {
    for (const move of action.moves) {
      ops.moveCrop(move.cropId, move.from);
    }
    return () => {
      for (const move of action.moves) {
        ops.moveCrop(move.cropId, move.to);
      }
    };
  }
  if (action.type === 'plant') {
    const planted = action.cropIds
      .map((cropId) => ops.findCrop(cropId))
      .filter((crop): crop is CropPlacementItem => crop !== null);
    ops.removeCrops(action.cropIds);
    return () => ops.restoreCrops(planted);
  }
  if (action.type === 'remove-crop') {
    ops.restoreCrops(action.crops);
    return () =>
      ops.removeCrops(
        action.crops.map((crop) => crop.id),
        action.removal
      );
  }
  if (action.type === 'change-crop-status') {
    ops.setCropStatuses(toStatusUpdates(action.changes, 'from'));
    return () => ops.setCropStatuses(toStatusUpdates(action.changes, 'to'));
  }
  return undefined;
}
