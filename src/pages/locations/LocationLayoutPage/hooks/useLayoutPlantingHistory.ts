import { useCallback, useMemo } from 'react';

import type {
  Coordinates,
  CropGrowthStatus
} from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  CropRemoval,
  LayoutCreateInput,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { cropMoveRecords, findCropById } from './layoutHistoryCrops';
import { revertEditAction, toStatusUpdates } from './layoutHistoryRevert';
import {
  CORRECTION_SIDES,
  type CorrectionSide,
  type CropCorrectionTransition
} from './layoutPlantingDraftCorrections';
import { MISTAKE_REMOVAL } from './layoutPlantingDraftRemovals';
import type { CropStatusUpdate } from './layoutPlantingDraftStatus';
import {
  correctionRecord,
  removalRecord,
  statusRecord,
  type CropToCorrect
} from './plantingHistoryRecords';
import {
  EDIT_ACTIONS,
  NEVER_LOCKED,
  useLayoutEditHistory,
  type EditAction,
  type UnplacedPlacement
} from './useLayoutEditHistory';

export type CropMoveInput = {
  readonly id: string;
  readonly position: Coordinates;
};

export interface PlantingDraftOps {
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly moveCrop: (id: string, position: Coordinates) => void;
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly clearMoves?: (ids: readonly string[]) => void;
  readonly removeCrops: (ids: readonly string[], removal?: CropRemoval) => void;
  readonly restoreCrops: (crops: readonly UnplacedCrop[]) => void;
  readonly setCropStatuses: (updates: readonly CropStatusUpdate[]) => void;
  readonly correctCrops?: (
    corrections: readonly CropCorrectionTransition[],
    side: CorrectionSide
  ) => void;
}

export interface LayoutPlantingHistory {
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly moveHole: (moves: readonly CropMoveInput[]) => void;
  readonly placeUnplaced: (placements: readonly UnplacedPlacement[]) => void;
  readonly removeCrops: (ids: readonly string[], removal?: CropRemoval) => void;
  readonly changeCropsStatus: (
    ids: readonly string[],
    status: CropGrowthStatus
  ) => void;
  readonly correctCrops: (crops: readonly CropToCorrect[]) => void;
  readonly canUndo: boolean;
  readonly undo: () => void;
  readonly canRedo: boolean;
  readonly redo: () => void;
  readonly clear: () => void;
  readonly reset: () => void;
}

const NO_UNPLACED: ReadonlyMap<string, readonly UnplacedCrop[]> = new Map();
const NOTHING = (): void => undefined;
const NOTHING_ADDED: readonly string[] = [];

export function useLayoutPlantingHistory(
  draft: PlantingDraftOps,
  effectiveCropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  effectiveUnplacedByBed = NO_UNPLACED,
  isLocked: () => boolean = NEVER_LOCKED
): LayoutPlantingHistory {
  const {
    addCrops: draftAddCrops,
    moveCrop: draftMoveCrop,
    moveCrops: draftMoveCrops,
    removeCrops: draftRemoveCrops,
    restoreCrops: draftRestoreCrops,
    setCropStatuses: draftSetCropStatuses,
    clearMoves: draftClearMoves = NOTHING,
    correctCrops: draftCorrectCrops = NOTHING
  } = draft;

  const findCrop = useCallback(
    (id: string) => findCropById(effectiveCropsByBed, id),
    [effectiveCropsByBed]
  );
  const findAnyCrop = useCallback(
    (id: string): UnplacedCrop | null =>
      findCrop(id) ?? findCropById(effectiveUnplacedByBed, id),
    [findCrop, effectiveUnplacedByBed]
  );

  const onRevert = useCallback(
    (action: EditAction): (() => void) | void =>
      revertEditAction(action, {
        moveCrop: draftMoveCrop,
        moveCrops: draftMoveCrops,
        clearMoves: draftClearMoves,
        removeCrops: draftRemoveCrops,
        restoreCrops: draftRestoreCrops,
        setCropStatuses: draftSetCropStatuses,
        correctCrops: draftCorrectCrops,
        findCrop
      }),
    [
      draftMoveCrop,
      draftMoveCrops,
      draftClearMoves,
      draftRemoveCrops,
      draftRestoreCrops,
      draftSetCropStatuses,
      draftCorrectCrops,
      findCrop
    ]
  );

  const { push, canUndo, undo, canRedo, redo, clear, reset } =
    useLayoutEditHistory({
      onRevert,
      isLocked
    });

  const moveCrops = useCallback(
    (moves: readonly CropMoveInput[]): void => {
      if (isLocked()) return;
      const records = cropMoveRecords(moves, findCrop);
      draftMoveCrops(moves);
      for (const record of records) {
        push({ type: EDIT_ACTIONS.moveCrop, ...record });
      }
    },
    [draftMoveCrops, findCrop, push, isLocked]
  );

  const moveHole = useCallback(
    (moves: readonly CropMoveInput[]): void => {
      if (isLocked()) return;
      const records = cropMoveRecords(moves, findCrop);
      if (records.length === 0) return;
      draftMoveCrops(moves);
      push({ type: EDIT_ACTIONS.moveCrops, moves: records });
    },
    [draftMoveCrops, findCrop, push, isLocked]
  );

  const placeUnplaced = useCallback(
    (placements: readonly UnplacedPlacement[]): void => {
      if (isLocked()) return;
      if (placements.length === 0) return;
      draftMoveCrops(
        placements.map(({ cropId, position }) => ({ id: cropId, position }))
      );
      push({ type: EDIT_ACTIONS.placeUnplaced, placements });
    },
    [draftMoveCrops, push, isLocked]
  );

  const addCrops = useCallback(
    (inputs: readonly LayoutCreateInput[]): readonly string[] => {
      if (isLocked()) return NOTHING_ADDED;
      const ids = draftAddCrops(inputs);
      if (ids.length > 0) {
        push({
          type: EDIT_ACTIONS.plant,
          cropIds: ids,
          bedId: inputs[0].bedId
        });
      }
      return ids;
    },
    [draftAddCrops, push, isLocked]
  );

  const removeCrops = useCallback(
    (ids: readonly string[], removal: CropRemoval = MISTAKE_REMOVAL): void => {
      if (isLocked()) return;
      const record = removalRecord(ids, removal, findAnyCrop);
      draftRemoveCrops(ids, removal);
      if (record) push(record);
    },
    [draftRemoveCrops, findAnyCrop, push, isLocked]
  );

  const changeCropsStatus = useCallback(
    (ids: readonly string[], status: CropGrowthStatus): void => {
      if (isLocked()) return;
      const record = statusRecord(ids, status, findAnyCrop);
      if (!record) return;
      draftSetCropStatuses(toStatusUpdates(record.changes, 'to'));
      push(record);
    },
    [draftSetCropStatuses, findAnyCrop, push, isLocked]
  );

  const correctCrops = useCallback(
    (crops: readonly CropToCorrect[]): void => {
      if (isLocked()) return;
      const record = correctionRecord(crops);
      if (!record) return;
      draftCorrectCrops(record.corrections, CORRECTION_SIDES.to);
      push(record);
    },
    [draftCorrectCrops, push, isLocked]
  );

  return useMemo(
    () => ({
      addCrops,
      moveCrops,
      moveHole,
      placeUnplaced,
      removeCrops,
      changeCropsStatus,
      correctCrops,
      canUndo,
      undo,
      canRedo,
      redo,
      clear,
      reset
    }),
    [
      addCrops,
      moveCrops,
      moveHole,
      placeUnplaced,
      removeCrops,
      changeCropsStatus,
      correctCrops,
      canUndo,
      undo,
      canRedo,
      redo,
      clear,
      reset
    ]
  );
}
