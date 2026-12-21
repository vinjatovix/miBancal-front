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
import { isKnownGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import { cropMoveRecords, findCropById } from './layoutHistoryCrops';
import { revertEditAction, toStatusUpdates } from './layoutHistoryRevert';
import { MISTAKE_REMOVAL } from './layoutPlantingDraftRemovals';
import type { CropStatusUpdate } from './layoutPlantingDraftStatus';
import {
  useLayoutEditHistory,
  type CropStatusTransition,
  type EditAction,
  type UnplacedPlacement
} from './useLayoutEditHistory';

export type CropMoveInput = {
  readonly id: string;
  readonly position: Coordinates;
};

export interface PlantingDraftOps {
  readonly addCrop: (input: LayoutCreateInput) => string;
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly moveCrop: (id: string, position: Coordinates) => void;
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly clearMoves?: (ids: readonly string[]) => void;
  readonly removeCrops: (ids: readonly string[], removal?: CropRemoval) => void;
  readonly restoreCrops: (crops: readonly UnplacedCrop[]) => void;
  readonly setCropStatuses: (updates: readonly CropStatusUpdate[]) => void;
}

export interface LayoutPlantingHistory {
  readonly addCrop: (input: LayoutCreateInput) => string;
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly moveCrop: (id: string, position: Coordinates) => void;
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly moveHole: (moves: readonly CropMoveInput[]) => void;
  readonly placeUnplaced: (placements: readonly UnplacedPlacement[]) => void;
  readonly removeCrops: (ids: readonly string[], removal?: CropRemoval) => void;
  readonly changeCropsStatus: (
    ids: readonly string[],
    status: CropGrowthStatus
  ) => void;
  readonly canUndo: boolean;
  readonly undo: () => void;
  readonly canRedo: boolean;
  readonly redo: () => void;
  readonly clear: () => void;
  readonly reset: () => void;
}

const NO_UNPLACED: ReadonlyMap<string, readonly UnplacedCrop[]> = new Map();
const NO_CLEAR = (): void => undefined;

export function useLayoutPlantingHistory(
  draft: PlantingDraftOps,
  effectiveCropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  effectiveUnplacedByBed = NO_UNPLACED
): LayoutPlantingHistory {
  const {
    addCrops: draftAddCrops,
    moveCrop: draftMoveCrop,
    moveCrops: draftMoveCrops,
    removeCrops: draftRemoveCrops,
    restoreCrops: draftRestoreCrops,
    setCropStatuses: draftSetCropStatuses,
    clearMoves: draftClearMoves = NO_CLEAR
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
        findCrop
      }),
    [
      draftMoveCrop,
      draftMoveCrops,
      draftClearMoves,
      draftRemoveCrops,
      draftRestoreCrops,
      draftSetCropStatuses,
      findCrop
    ]
  );

  const { push, canUndo, undo, canRedo, redo, clear, reset } =
    useLayoutEditHistory({
      onRevert
    });

  const moveCrop = useCallback(
    (id: string, position: Coordinates): void => {
      const [record] = cropMoveRecords([{ id, position }], findCrop);
      draftMoveCrop(id, position);
      if (record) push({ type: 'move-crop', ...record });
    },
    [draftMoveCrop, findCrop, push]
  );

  const moveCrops = useCallback(
    (moves: readonly CropMoveInput[]): void => {
      const records = cropMoveRecords(moves, findCrop);
      draftMoveCrops(moves);
      for (const record of records) push({ type: 'move-crop', ...record });
    },
    [draftMoveCrops, findCrop, push]
  );

  const moveHole = useCallback(
    (moves: readonly CropMoveInput[]): void => {
      const records = cropMoveRecords(moves, findCrop);
      if (records.length === 0) return;
      draftMoveCrops(moves);
      push({ type: 'move-crops', moves: records });
    },
    [draftMoveCrops, findCrop, push]
  );

  const placeUnplaced = useCallback(
    (placements: readonly UnplacedPlacement[]): void => {
      if (placements.length === 0) return;
      draftMoveCrops(
        placements.map(({ cropId, position }) => ({ id: cropId, position }))
      );
      push({ type: 'place-unplaced', placements });
    },
    [draftMoveCrops, push]
  );

  const addCrops = useCallback(
    (inputs: readonly LayoutCreateInput[]): readonly string[] => {
      const ids = draftAddCrops(inputs);
      if (ids.length > 0) {
        push({ type: 'plant', cropIds: ids, bedId: inputs[0].bedId });
      }
      return ids;
    },
    [draftAddCrops, push]
  );

  const addCrop = useCallback(
    (input: LayoutCreateInput): string => addCrops([input])[0],
    [addCrops]
  );

  const removeCrops = useCallback(
    (ids: readonly string[], removal: CropRemoval = MISTAKE_REMOVAL): void => {
      const removed = ids
        .map((id) => findAnyCrop(id))
        .filter((crop): crop is UnplacedCrop => crop !== null);
      draftRemoveCrops(ids, removal);
      if (removed.length > 0) {
        push({
          type: 'remove-crop',
          bedId: removed[0].bedId,
          crops: removed,
          removal
        });
      }
    },
    [draftRemoveCrops, findAnyCrop, push]
  );

  const changeCropsStatus = useCallback(
    (ids: readonly string[], status: CropGrowthStatus): void => {
      const changes = ids.flatMap((cropId): CropStatusTransition[] => {
        const from = findAnyCrop(cropId)?.growthStatus;
        return from && isKnownGrowthStatus(from) && from !== status
          ? [{ cropId, from, to: status }]
          : [];
      });
      if (changes.length === 0) return;
      draftSetCropStatuses(toStatusUpdates(changes, 'to'));
      push({ type: 'change-crop-status', changes });
    },
    [draftSetCropStatuses, findAnyCrop, push]
  );

  return useMemo(
    () => ({
      addCrop,
      addCrops,
      moveCrop,
      moveCrops,
      moveHole,
      placeUnplaced,
      removeCrops,
      changeCropsStatus,
      canUndo,
      undo,
      canRedo,
      redo,
      clear,
      reset
    }),
    [
      addCrop,
      addCrops,
      moveCrop,
      moveCrops,
      moveHole,
      placeUnplaced,
      removeCrops,
      changeCropsStatus,
      canUndo,
      undo,
      canRedo,
      redo,
      clear,
      reset
    ]
  );
}
