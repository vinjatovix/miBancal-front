import { useCallback, useState } from 'react';

import type { BedType } from '../../../../types/Bed/Bed';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropRemoval,
  CropRemovals,
  LayoutCreateInput,
  NewCrop,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { isPlacedCrop } from '../../../../shared/utils/placedCrop';
import { buildNewCrops } from './layoutPlantingDraftCrops';
import {
  applyMoves,
  restoreMovedPositions,
  withoutMoves
} from './layoutPlantingDraftMoves';
import {
  MISTAKE_REMOVAL,
  applyRemovals,
  withoutRemovals
} from './layoutPlantingDraftRemovals';
import {
  applyCreatedStatuses,
  applyStatusChanges,
  restoreStatusChanges,
  withoutStatusChanges,
  type CropStatusUpdate,
  type StatusChanges
} from './layoutPlantingDraftStatus';

interface LayoutMoveInput {
  readonly id: string;
  readonly position: Coordinates;
}

function isNewCrop(crop: UnplacedCrop): crop is NewCrop {
  return isPlacedCrop(crop) && crop.isNew === true && crop.sownAt !== undefined;
}

interface UsePlantingDraftStateParams {
  readonly serverById: ReadonlyMap<string, UnplacedCrop>;
  readonly bedsById?: ReadonlyMap<string, { readonly bedType?: BedType }>;
}

export function usePlantingDraftState({
  serverById,
  bedsById
}: UsePlantingDraftStateParams) {
  const [created, setCreated] = useState<readonly NewCrop[]>([]);
  const [moved, setMoved] = useState<ReadonlyMap<string, Coordinates>>(
    new Map()
  );
  const [removals, setRemovals] = useState<CropRemovals>(new Map());
  const [statusChanges, setStatusChanges] = useState<StatusChanges>(new Map());

  const addCrops = useCallback(
    (inputs: readonly LayoutCreateInput[]): readonly string[] => {
      if (inputs.length === 0) return [];
      const newCrops = buildNewCrops(inputs, bedsById);
      setCreated((prev) => [...prev, ...newCrops]);
      return newCrops.map((crop) => crop.id);
    },
    [bedsById]
  );

  const addCrop = useCallback(
    (input: LayoutCreateInput): string => addCrops([input])[0],
    [addCrops]
  );

  const moveCrops = useCallback(
    (moves: readonly LayoutMoveInput[]) => {
      if (moves.length === 0) return;
      const moveMap = new Map(moves.map((move) => [move.id, move.position]));
      setCreated((prevCreated) => {
        const createdIds = new Set(prevCreated.map((crop) => crop.id));
        setMoved((prev) => applyMoves(prev, moveMap, createdIds, serverById));
        if (!prevCreated.some((crop) => moveMap.has(crop.id)))
          return prevCreated;
        return prevCreated.map((crop) => {
          const position = moveMap.get(crop.id);
          return position ? { ...crop, position } : crop;
        });
      });
    },
    [serverById]
  );

  const moveCrop = useCallback(
    (id: string, position: Coordinates) => {
      moveCrops([{ id, position }]);
    },
    [moveCrops]
  );

  const clearMoves = useCallback((ids: readonly string[]) => {
    setMoved((prev) => withoutMoves(prev, ids));
  }, []);

  const removeCrops = useCallback(
    (ids: readonly string[], removal: CropRemoval = MISTAKE_REMOVAL) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setCreated((prevCreated) => {
        const createdIds = new Set(prevCreated.map((crop) => crop.id));
        setMoved((prevMoved) => {
          if (prevMoved.size === 0) return prevMoved;
          const next = new Map(prevMoved);
          for (const id of ids) next.delete(id);
          return next;
        });
        setRemovals((prev) => applyRemovals(prev, ids, removal, createdIds));
        return prevCreated.filter((crop) => !idSet.has(crop.id));
      });
      setStatusChanges((prev) => withoutStatusChanges(prev, ids));
    },
    []
  );

  const restoreCrops = useCallback(
    (crops: readonly UnplacedCrop[]) => {
      if (crops.length === 0) return;
      const ids = new Set(crops.map((crop) => crop.id));
      setRemovals((prev) => withoutRemovals(prev, ids));
      setCreated((prev) => {
        const existing = new Set(prev.map((crop) => crop.id));
        const readded = crops.filter(
          (crop): crop is NewCrop => isNewCrop(crop) && !existing.has(crop.id)
        );
        return readded.length > 0 ? [...prev, ...readded] : prev;
      });
      setMoved((prev) => restoreMovedPositions(prev, crops, serverById));
      setStatusChanges((prev) => restoreStatusChanges(prev, crops, serverById));
    },
    [serverById]
  );

  const setCropStatuses = useCallback(
    (updates: readonly CropStatusUpdate[]) => {
      if (updates.length === 0) return;
      setCreated((prev) => applyCreatedStatuses(prev, updates));
      setStatusChanges((prev) => applyStatusChanges(prev, updates, serverById));
    },
    [serverById]
  );

  const discardChanges = useCallback(() => {
    setCreated([]);
    setMoved(new Map());
    setRemovals(new Map());
    setStatusChanges(new Map());
  }, []);

  const dropPersisted = useCallback((ids: ReadonlySet<string>) => {
    if (ids.size === 0) return;
    setCreated((prev) => prev.filter((crop) => !ids.has(crop.id)));
    setMoved((prev) => new Map([...prev].filter(([id]) => !ids.has(id))));
    setRemovals((prev) => withoutRemovals(prev, ids));
    setStatusChanges((prev) => withoutStatusChanges(prev, ids));
  }, []);

  const replacePendingSeedLot = useCallback(
    (oldId: string, newId: string | null) => {
      setCreated((prev) =>
        prev.map((crop) => {
          if (crop.seedLotId !== oldId) return crop;
          return {
            ...crop,
            seedLotId: newId ?? undefined
          };
        })
      );
    },
    []
  );

  return {
    created,
    moved,
    removals,
    statusChanges,
    addCrop,
    addCrops,
    moveCrop,
    moveCrops,
    clearMoves,
    removeCrops,
    restoreCrops,
    setCropStatuses,
    replacePendingSeedLot,
    discardChanges,
    dropPersisted
  };
}
