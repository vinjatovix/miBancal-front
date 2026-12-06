import { useCallback, useMemo, useState } from 'react';

import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { runLayoutDraftSave } from './layoutDraftSave';
import { buildEffectiveCropsByBed } from './layoutPlantingDraftOverlay';
import {
  buildSavePayload,
  deriveEffectiveStatusChanges
} from './layoutPlantingDraftPayload';
import {
  applyCreatedStatuses,
  applyStatusChanges,
  restoreStatusChanges,
  withoutStatusChanges,
  type CropStatusUpdate,
  type StatusChanges
} from './layoutPlantingDraftStatus';
import type { LayoutCreateInput } from './layoutPlantingOperations';
import type { LayoutSaveResult } from './layoutSaveFailure';

export interface LayoutMoveInput {
  readonly id: string;
  readonly position: Coordinates;
}

export interface UseLayoutPlantingDraftParams {
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly invalidateBeds: (bedIds: readonly string[]) => Promise<void>;
}

export function useLayoutPlantingDraft({
  cropsByBed,
  invalidateBeds
}: UseLayoutPlantingDraftParams) {
  const [created, setCreated] = useState<readonly CropPlacementItem[]>([]);
  const [moved, setMoved] = useState<ReadonlyMap<string, Coordinates>>(
    new Map()
  );
  const [deleted, setDeleted] = useState<ReadonlySet<string>>(new Set());
  const [statusChanges, setStatusChanges] = useState<StatusChanges>(new Map());
  const [isSaving, setIsSaving] = useState(false);

  const serverById = useMemo(() => {
    const map = new Map<string, CropPlacementItem>();
    for (const crops of cropsByBed.values()) {
      for (const crop of crops) map.set(crop.id, crop);
    }
    return map;
  }, [cropsByBed]);

  const effectiveStatusChanges = useMemo(
    () => deriveEffectiveStatusChanges(statusChanges, deleted, serverById),
    [statusChanges, deleted, serverById]
  );

  const effectiveCropsByBed = useMemo(
    () =>
      buildEffectiveCropsByBed(cropsByBed, serverById, {
        created,
        moved,
        deleted,
        statusChanges: effectiveStatusChanges
      }),
    [cropsByBed, serverById, created, moved, deleted, effectiveStatusChanges]
  );

  const pendingCount =
    created.length + moved.size + deleted.size + effectiveStatusChanges.size;
  const hasChanges = pendingCount > 0;

  const addCrops = useCallback(
    (inputs: readonly LayoutCreateInput[]): readonly string[] => {
      if (inputs.length === 0) return [];
      const newCrops: CropPlacementItem[] = inputs.map((input) => ({
        id: crypto.randomUUID(),
        bedId: input.bedId,
        plantId: input.plantId,
        commonName: input.commonName,
        scientificName: input.scientificName,
        position: input.position,
        vitalRadius: input.vitalRadius,
        growthStatus: 'planted',
        version: 0,
        isNew: true
      }));
      setCreated((prev) => [...prev, ...newCrops]);
      return newCrops.map((crop) => crop.id);
    },
    []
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
        setMoved((prevMoved) => {
          const next = new Map(prevMoved);
          let changed = false;
          for (const [id, position] of moveMap) {
            if (createdIds.has(id)) continue;
            const server = serverById.get(id);
            const isBackToOrigin =
              server?.position.x === position.x &&
              server.position.y === position.y;
            if (isBackToOrigin) {
              if (next.delete(id)) changed = true;
            } else {
              next.set(id, position);
              changed = true;
            }
          }
          return changed ? next : prevMoved;
        });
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

  const removeCrops = useCallback((ids: readonly string[]) => {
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
      setDeleted((prevDeleted) => {
        const next = new Set(prevDeleted);
        for (const id of ids) if (!createdIds.has(id)) next.add(id);
        return next;
      });
      return prevCreated.filter((crop) => !idSet.has(crop.id));
    });
    setStatusChanges((prev) => withoutStatusChanges(prev, ids));
  }, []);

  const restoreCrops = useCallback(
    (crops: readonly CropPlacementItem[]) => {
      if (crops.length === 0) return;
      const ids = new Set(crops.map((crop) => crop.id));
      setDeleted((prev) => {
        if (prev.size === 0) return prev;
        const next = new Set(prev);
        for (const id of ids) next.delete(id);
        return next;
      });
      setCreated((prev) => {
        const existing = new Set(prev.map((crop) => crop.id));
        const readded = crops.filter(
          (crop) => crop.isNew && !existing.has(crop.id)
        );
        return readded.length > 0 ? [...prev, ...readded] : prev;
      });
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
    setDeleted(new Set());
    setStatusChanges(new Map());
  }, []);

  const dropPersisted = useCallback((ids: ReadonlySet<string>) => {
    if (ids.size === 0) return;
    setCreated((prev) => prev.filter((crop) => !ids.has(crop.id)));
    setMoved((prev) => new Map([...prev].filter(([id]) => !ids.has(id))));
    setDeleted((prev) => new Set([...prev].filter((id) => !ids.has(id))));
    setStatusChanges((prev) => withoutStatusChanges(prev, ids));
  }, []);

  const save = useCallback(async (): Promise<LayoutSaveResult> => {
    if (isSaving || !hasChanges) return { kind: 'noop' };
    setIsSaving(true);
    try {
      return await runLayoutDraftSave(
        buildSavePayload(
          created,
          moved,
          deleted,
          effectiveStatusChanges,
          serverById
        ),
        {
          effectiveCropsByBed,
          invalidateBeds,
          onSaved: discardChanges,
          onFailed: dropPersisted
        }
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    isSaving,
    hasChanges,
    created,
    moved,
    deleted,
    effectiveStatusChanges,
    serverById,
    effectiveCropsByBed,
    discardChanges,
    dropPersisted,
    invalidateBeds
  ]);

  return {
    effectiveCropsByBed,
    pendingCount,
    hasChanges,
    isSaving,
    addCrop,
    addCrops,
    moveCrop,
    moveCrops,
    removeCrops,
    restoreCrops,
    setCropStatuses,
    discardChanges,
    save
  };
}
