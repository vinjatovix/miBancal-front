import { useCallback, useMemo, useState } from 'react';

import type { BedType } from '../../../../types/Bed/Bed';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { runLayoutDraftSave } from './layoutDraftSave';
import {
  buildEffectiveCropsByBed,
  buildEffectiveUnplacedByBed,
  indexServerCrops,
  type UnplacedByBed
} from './layoutPlantingDraftOverlay';
import {
  buildSavePayload,
  deriveEffectiveStatusChanges
} from './layoutPlantingDraftPayload';
import type { LayoutSaveResult } from './layoutSaveFailure';
import { usePlantingDraftState } from './usePlantingDraftState';

export interface UseLayoutPlantingDraftParams {
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed?: UnplacedByBed;
  readonly invalidateBeds: (bedIds: readonly string[]) => Promise<void>;
  readonly bedsById?: ReadonlyMap<string, { readonly bedType?: BedType }>;
}

const NO_UNPLACED: UnplacedByBed = new Map();

export function useLayoutPlantingDraft({
  cropsByBed,
  unplacedByBed = NO_UNPLACED,
  invalidateBeds,
  bedsById
}: UseLayoutPlantingDraftParams) {
  const [isSaving, setIsSaving] = useState(false);

  const serverById = useMemo(
    () => indexServerCrops(cropsByBed, unplacedByBed),
    [cropsByBed, unplacedByBed]
  );

  const {
    created,
    moved,
    removals,
    statusChanges,
    discardChanges,
    dropPersisted,
    ...operations
  } = usePlantingDraftState({ serverById, bedsById });

  const effectiveStatusChanges = useMemo(
    () => deriveEffectiveStatusChanges(statusChanges, removals, serverById),
    [statusChanges, removals, serverById]
  );

  const overlay = useMemo(
    () => ({ created, moved, removals, statusChanges: effectiveStatusChanges }),
    [created, moved, removals, effectiveStatusChanges]
  );
  const effectiveCropsByBed = useMemo(
    () =>
      buildEffectiveCropsByBed(cropsByBed, serverById, overlay, unplacedByBed),
    [cropsByBed, serverById, overlay, unplacedByBed]
  );
  const effectiveUnplacedByBed = useMemo(
    () => buildEffectiveUnplacedByBed(unplacedByBed, overlay),
    [unplacedByBed, overlay]
  );

  const pendingCount =
    created.length + moved.size + removals.size + effectiveStatusChanges.size;
  const hasChanges = pendingCount > 0;

  const save = useCallback(async (): Promise<LayoutSaveResult> => {
    if (isSaving || !hasChanges) return { kind: 'noop' };
    setIsSaving(true);
    try {
      return await runLayoutDraftSave(
        buildSavePayload(
          created,
          moved,
          removals,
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
    removals,
    effectiveStatusChanges,
    serverById,
    effectiveCropsByBed,
    discardChanges,
    dropPersisted,
    invalidateBeds
  ]);

  return {
    effectiveCropsByBed,
    effectiveUnplacedByBed,
    pendingCount,
    hasChanges,
    isSaving,
    ...operations,
    discardChanges,
    save
  };
}
