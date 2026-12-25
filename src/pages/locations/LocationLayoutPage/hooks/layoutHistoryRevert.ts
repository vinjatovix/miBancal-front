import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  CropRemoval,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  CORRECTION_SIDES,
  type CorrectionSide,
  type CropCorrectionTransition
} from './layoutPlantingDraftCorrections';
import type { CropStatusUpdate } from './layoutPlantingDraftStatus';
import {
  EDIT_ACTIONS,
  type CropStatusTransition,
  type EditAction
} from './useLayoutEditHistory';

export interface RevertDraftOperations {
  readonly moveCrop: (id: string, position: Coordinates) => void;
  readonly moveCrops: (
    moves: readonly { readonly id: string; readonly position: Coordinates }[]
  ) => void;
  readonly clearMoves: (ids: readonly string[]) => void;
  readonly removeCrops: (ids: readonly string[], removal?: CropRemoval) => void;
  readonly restoreCrops: (crops: readonly UnplacedCrop[]) => void;
  readonly setCropStatuses: (updates: readonly CropStatusUpdate[]) => void;
  readonly correctCrops: (
    corrections: readonly CropCorrectionTransition[],
    side: CorrectionSide
  ) => void;
  readonly findCrop: (id: string) => CropPlacementItem | null;
}

type Redo = () => void;

type ActionOf<T extends EditAction['type']> = Extract<EditAction, { type: T }>;

export function toStatusUpdates(
  changes: readonly CropStatusTransition[],
  side: 'from' | 'to'
): readonly CropStatusUpdate[] {
  return changes.map((change) => ({ id: change.cropId, status: change[side] }));
}

function revertMoves(
  moves: readonly {
    readonly cropId: string;
    readonly from: Coordinates;
    readonly to: Coordinates;
  }[],
  ops: RevertDraftOperations
): Redo {
  for (const move of moves) ops.moveCrop(move.cropId, move.from);
  return () => {
    for (const move of moves) ops.moveCrop(move.cropId, move.to);
  };
}

function revertPlant(
  action: ActionOf<typeof EDIT_ACTIONS.plant>,
  ops: RevertDraftOperations
): Redo {
  const planted = action.cropIds
    .map((cropId) => ops.findCrop(cropId))
    .filter((crop): crop is CropPlacementItem => crop !== null);
  ops.removeCrops(action.cropIds);
  return () => ops.restoreCrops(planted);
}

function revertRemoval(
  action: ActionOf<typeof EDIT_ACTIONS.removeCrop>,
  ops: RevertDraftOperations
): Redo {
  ops.restoreCrops(action.crops);
  return () =>
    ops.removeCrops(
      action.crops.map((crop) => crop.id),
      action.removal
    );
}

function revertPlacement(
  action: ActionOf<typeof EDIT_ACTIONS.placeUnplaced>,
  ops: RevertDraftOperations
): Redo {
  ops.clearMoves(action.placements.map((placement) => placement.cropId));
  return () =>
    ops.moveCrops(
      action.placements.map(({ cropId, position }) => ({
        id: cropId,
        position
      }))
    );
}

function revertStatus(
  action: ActionOf<typeof EDIT_ACTIONS.changeCropStatus>,
  ops: RevertDraftOperations
): Redo {
  ops.setCropStatuses(toStatusUpdates(action.changes, 'from'));
  return () => ops.setCropStatuses(toStatusUpdates(action.changes, 'to'));
}

function revertCorrection(
  { corrections }: ActionOf<typeof EDIT_ACTIONS.correctCrops>,
  ops: RevertDraftOperations
): Redo {
  ops.correctCrops(corrections, CORRECTION_SIDES.from);
  return () => ops.correctCrops(corrections, CORRECTION_SIDES.to);
}

export function revertEditAction(
  action: EditAction,
  ops: RevertDraftOperations
): Redo | void {
  switch (action.type) {
    case EDIT_ACTIONS.moveCrop:
      return revertMoves([action], ops);
    case EDIT_ACTIONS.moveCrops:
      return revertMoves(action.moves, ops);
    case EDIT_ACTIONS.plant:
      return revertPlant(action, ops);
    case EDIT_ACTIONS.removeCrop:
      return revertRemoval(action, ops);
    case EDIT_ACTIONS.placeUnplaced:
      return revertPlacement(action, ops);
    case EDIT_ACTIONS.changeCropStatus:
      return revertStatus(action, ops);
    case EDIT_ACTIONS.correctCrops:
      return revertCorrection(action, ops);
    default:
      return undefined;
  }
}
