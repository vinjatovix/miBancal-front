import { useCallback, useMemo, useRef, useState } from 'react';

import type { BedType } from '../../../../types/Bed/Bed';
import type { PlantInstanceResponse } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { runLayoutDraftSave } from './layoutDraftSave';
import { deriveEffectiveCorrections } from './correctionReconciliation';
import type { CropDetailsById } from './layoutPlantingDraftCorrections';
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
import {
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveResult
} from './layoutSaveFailure';
import {
  useCropCorrectionState,
  type CropCorrectionState
} from './useCropCorrectionState';
import { usePlantingDraftState } from './usePlantingDraftState';

export interface UseLayoutPlantingDraftParams {
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed?: UnplacedByBed;
  readonly storeUpdatedCrops?: (
    crops: readonly PlantInstanceResponse[]
  ) => void;
  readonly invalidateBeds: (bedIds: readonly string[]) => Promise<void>;
  readonly bedsById?: ReadonlyMap<string, { readonly bedType?: BedType }>;
  readonly correctionState?: CropCorrectionState;
  readonly cropDetailsById?: CropDetailsById;
  readonly today: string;
}

const NO_UNPLACED: UnplacedByBed = new Map();
const NO_DETAILS: CropDetailsById = new Map();
const WITHOUT_DETAILS_CACHE = (): void => undefined;

export function useLayoutPlantingDraft({
  cropsByBed,
  unplacedByBed = NO_UNPLACED,
  storeUpdatedCrops = WITHOUT_DETAILS_CACHE,
  invalidateBeds,
  bedsById,
  correctionState: sharedCorrectionState,
  cropDetailsById = NO_DETAILS,
  today
}: UseLayoutPlantingDraftParams) {
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const serverById = useMemo(
    () => indexServerCrops(cropsByBed, unplacedByBed),
    [cropsByBed, unplacedByBed]
  );

  const correctionState = useCropCorrectionState(sharedCorrectionState);
  const {
    created,
    moved,
    removals,
    statusChanges,
    corrections,
    discardChanges,
    dropPersisted,
    ...operations
  } = usePlantingDraftState({ serverById, bedsById, correctionState });

  const effectiveStatusChanges = useMemo(
    () => deriveEffectiveStatusChanges(statusChanges, removals, serverById),
    [statusChanges, removals, serverById]
  );

  const effectiveCorrections = useMemo(
    () =>
      deriveEffectiveCorrections(
        corrections,
        removals,
        cropDetailsById,
        serverById,
        today
      ),
    [corrections, removals, cropDetailsById, serverById, today]
  );

  const overlay = useMemo(
    () => ({
      created,
      moved,
      removals,
      statusChanges: effectiveStatusChanges,
      corrections: effectiveCorrections
    }),
    [created, moved, removals, effectiveStatusChanges, effectiveCorrections]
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
    created.length +
    moved.size +
    removals.size +
    effectiveStatusChanges.size +
    effectiveCorrections.size;
  const hasChanges = pendingCount > 0;

  const save = useCallback(async (): Promise<LayoutSaveResult> => {
    if (isSavingRef.current || !hasChanges) {
      return { kind: LAYOUT_SAVE_RESULTS.noop };
    }
    isSavingRef.current = true;
    setIsSaving(true);
    try {
      return await runLayoutDraftSave(
        buildSavePayload(
          created,
          moved,
          removals,
          effectiveStatusChanges,
          effectiveCorrections,
          serverById
        ),
        {
          effectiveCropsByBed,
          storeUpdatedCrops,
          invalidateBeds,
          onSaved: discardChanges,
          onFailed: dropPersisted,
          findCropName: (id) =>
            (serverById.get(id) ?? created.find((crop) => crop.id === id))
              ?.commonName
        }
      );
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [
    hasChanges,
    created,
    moved,
    removals,
    effectiveStatusChanges,
    effectiveCorrections,
    serverById,
    effectiveCropsByBed,
    discardChanges,
    dropPersisted,
    storeUpdatedCrops,
    invalidateBeds
  ]);

  return {
    effectiveCropsByBed,
    effectiveUnplacedByBed,
    created,
    removals,
    effectiveCorrections,
    pendingCount,
    hasChanges,
    isSaving,
    ...operations,
    discardChanges,
    save
  };
}
