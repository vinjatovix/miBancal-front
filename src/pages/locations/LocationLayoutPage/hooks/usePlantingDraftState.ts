import { useCallback, useLayoutEffect, useRef, useState } from 'react';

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
import {
  applyCorrections,
  applyCreatedCorrections,
  replaceCorrectedSeedLot,
  withoutCorrections,
  type CorrectionSide,
  type CropCorrectionTransition
} from './layoutPlantingDraftCorrections';
import type { PlantingChanges } from './plantingDraftReconciliation';
import type { CropCorrectionState } from './useCropCorrectionState';
import { buildNewCrops } from './layoutPlantingDraftCrops';
import {
  applyMoves,
  restoreMovedPositions,
  withoutMoves
} from './layoutPlantingDraftMoves';
import type { PersistedChanges } from './layoutPlantingDraftPayload';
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
  readonly correctionState: CropCorrectionState;
}

export function usePlantingDraftState({
  serverById,
  bedsById,
  correctionState: { corrections, setCorrections }
}: UsePlantingDraftStateParams) {
  const [created, setCreated] = useState<readonly NewCrop[]>([]);
  const latestCreatedRef = useRef(created);
  useLayoutEffect(() => {
    latestCreatedRef.current = created;
  }, [created]);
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

  const correctCrops = useCallback(
    (
      transitions: readonly CropCorrectionTransition[],
      side: CorrectionSide
    ) => {
      const createdIds = new Set(
        latestCreatedRef.current.map((crop) => crop.id)
      );
      const saved = transitions.filter(({ cropId }) => !createdIds.has(cropId));
      setCreated((prev) =>
        applyCreatedCorrections(prev, transitions, side, bedsById)
      );
      setCorrections((prev) => applyCorrections(prev, saved, side));
    },
    [setCorrections, bedsById]
  );

  const discardChanges = useCallback(() => {
    setCreated([]);
    setMoved(new Map());
    setRemovals(new Map());
    setStatusChanges(new Map());
    setCorrections(new Map());
  }, [setCorrections]);

  const dropPersisted = useCallback(
    ({ resolvedIds, correctedIds }: PersistedChanges) => {
      setCreated((prev) => prev.filter((crop) => !resolvedIds.has(crop.id)));
      setMoved((prev) => withoutMoves(prev, resolvedIds));
      setRemovals((prev) => withoutRemovals(prev, resolvedIds));
      setStatusChanges((prev) => withoutStatusChanges(prev, resolvedIds));
      setCorrections((prev) =>
        withoutCorrections(prev, [...resolvedIds, ...correctedIds])
      );
    },
    [setCorrections]
  );

  const replaceChanges = useCallback((changes: PlantingChanges) => {
    setCreated(changes.created);
    setMoved(changes.moved);
    setRemovals(changes.removals);
    setStatusChanges(changes.statusChanges);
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
      setCorrections((prev) => replaceCorrectedSeedLot(prev, oldId, newId));
    },
    [setCorrections]
  );

  return {
    created,
    moved,
    removals,
    statusChanges,
    corrections,
    addCrops,
    moveCrop,
    moveCrops,
    clearMoves,
    removeCrops,
    restoreCrops,
    setCropStatuses,
    correctCrops,
    replacePendingSeedLot,
    discardChanges,
    dropPersisted,
    replaceChanges
  };
}
