import { useCallback, useMemo } from 'react';

import type { BedType } from '../../../../types/Bed/Bed';
import type { PlantInstanceResponse } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { RESTING_BRUSH_STATE } from './interaction/layoutInteractionReducer';
import { canStartSaving } from './interaction/planSaving';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import { SAVE_PHASES } from './interaction/savePhases';
import { useSaveLock } from './interaction/useSaveLock';
import { runLayoutDraftSave } from './layoutDraftSave';
import { LAYOUT_RELOADS } from './layoutReload';
import { deriveEffectiveCorrections } from './correctionReconciliation';
import {
  withoutCorrections,
  type CropDetailsById
} from './layoutPlantingDraftCorrections';
import {
  buildEffectiveCropsByBed,
  buildEffectiveUnplacedByBed,
  indexServerCrops,
  type UnplacedByBed
} from './layoutPlantingDraftOverlay';
import {
  buildSavePayload,
  deriveEffectiveStatusChanges,
  hasChangesOutOfReach
} from './layoutPlantingDraftPayload';
import {
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveResult
} from './layoutSaveFailure';
import {
  useCropCorrectionState,
  type CropCorrectionState
} from './useCropCorrectionState';
import { WITHOUT_PLAN_CACHE, type LayoutPlanCache } from './useLayoutPlanCache';
import { countPendingChanges } from './pendingChanges';
import { withoutPersisted } from './plantingDraftReconciliation';
import { usePlantingDraftState } from './usePlantingDraftState';
import {
  usePlantingReconciliation,
  withEverythingPending
} from './usePlantingReconciliation';

export interface UseLayoutPlantingDraftParams {
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed?: UnplacedByBed;
  readonly storeUpdatedCrops?: (
    crops: readonly PlantInstanceResponse[]
  ) => void;
  readonly invalidateBeds: (bedIds: readonly string[]) => Promise<void>;
  readonly planCache?: LayoutPlanCache;
  readonly areCropsLoaded?: boolean;
  readonly bedsById?: ReadonlyMap<string, { readonly bedType?: BedType }>;
  readonly correctionState?: CropCorrectionState;
  readonly cropDetailsById?: CropDetailsById;
  readonly today: string;
  readonly interaction?: LayoutInteraction;
}

const NO_UNPLACED: UnplacedByBed = new Map();
const NO_DETAILS: CropDetailsById = new Map();
const WITHOUT_DETAILS_CACHE = (): void => undefined;
const WITHOUT_HISTORY = (): void => undefined;

export function useLayoutPlantingDraft({
  cropsByBed,
  unplacedByBed = NO_UNPLACED,
  storeUpdatedCrops = WITHOUT_DETAILS_CACHE,
  invalidateBeds,
  planCache = WITHOUT_PLAN_CACHE,
  areCropsLoaded = true,
  bedsById,
  correctionState: sharedCorrectionState,
  cropDetailsById = NO_DETAILS,
  today,
  interaction: sharedInteraction
}: UseLayoutPlantingDraftParams) {
  const interaction = useSharedInteraction(
    sharedInteraction,
    RESTING_BRUSH_STATE
  );
  const { getState } = interaction;
  const saveLock = useSaveLock(interaction);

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
    replaceChanges,
    ...operations
  } = usePlantingDraftState({ serverById, bedsById, correctionState });

  const changes = useMemo(
    () => ({ created, moved, removals, statusChanges }),
    [created, moved, removals, statusChanges]
  );
  const { rememberSent, forgetSent, reconcileWithReload } =
    usePlantingReconciliation({
      changes,
      replaceChanges,
      serverById,
      planCache,
      areCropsLoaded,
      interaction
    });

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

  const pendingCount = countPendingChanges(overlay);
  const hasChanges = pendingCount > 0;

  const save = useCallback(
    async (
      clearHistory: () => void = WITHOUT_HISTORY
    ): Promise<LayoutSaveResult> => {
      if (!hasChanges || !canStartSaving(getState())) {
        return { kind: LAYOUT_SAVE_RESULTS.noop };
      }
      saveLock.start();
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
            isAnyLeftOut: hasChangesOutOfReach(
              [moved, removals, statusChanges, effectiveCorrections],
              serverById
            ),
            storeUpdatedCrops,
            storeConfirmed: (confirmed) =>
              planCache.storeConfirmed(confirmed, created),
            reloadBeds: (bedIds) =>
              planCache.waitForReload(() => invalidateBeds(bedIds)),
            onCreationsSent: rememberSent,
            onConfirmed: () => saveLock.moveTo(SAVE_PHASES.savedReloading),
            onSaved: (reload) => {
              discardChanges();
              forgetSent();
              clearHistory();
              saveLock.moveTo(
                reload === LAYOUT_RELOADS.refreshed
                  ? SAVE_PHASES.idle
                  : SAVE_PHASES.savedAwaitingReload
              );
            },
            onFailed: (persisted, reload) => {
              const isRefreshed = reload === LAYOUT_RELOADS.refreshed;
              dropPersisted(persisted);
              const unsaved = withoutPersisted(changes, persisted);
              const { kept, isAnyOverruled, isOnServer } = isRefreshed
                ? reconcileWithReload(unsaved)
                : withEverythingPending(unsaved);
              const unsavedCorrections = withoutCorrections(
                effectiveCorrections,
                [...persisted.resolvedIds, ...persisted.correctedIds]
              );
              const goneIds = [...unsavedCorrections.keys()].filter(
                (id) => !isOnServer(id)
              );
              if (kept !== unsaved) replaceChanges(kept);
              const remainingCount = countPendingChanges({
                ...kept,
                corrections: withoutCorrections(unsavedCorrections, goneIds)
              });
              const isAnyPersisted =
                persisted.resolvedIds.size + persisted.correctedIds.size > 0;
              const isNothingLeft = remainingCount === 0;
              if (isNothingLeft) {
                discardChanges();
                clearHistory();
              }
              saveLock.moveTo(
                isRefreshed
                  ? SAVE_PHASES.idle
                  : SAVE_PHASES.failedAwaitingReload
              );
              return {
                isSettled: isRefreshed && isNothingLeft,
                isAnyOverruled: isAnyOverruled || goneIds.length > 0,
                isPartlySaved:
                  isAnyPersisted ||
                  kept.created.length < unsaved.created.length,
                remainingCount
              };
            },
            findCropName: (id) =>
              (serverById.get(id) ?? created.find((crop) => crop.id === id))
                ?.commonName
          }
        );
      } finally {
        saveLock.releaseIfInterrupted();
      }
    },
    [
      hasChanges,
      getState,
      saveLock,
      created,
      moved,
      removals,
      statusChanges,
      effectiveStatusChanges,
      effectiveCorrections,
      changes,
      serverById,
      effectiveCropsByBed,
      discardChanges,
      dropPersisted,
      replaceChanges,
      rememberSent,
      forgetSent,
      reconcileWithReload,
      storeUpdatedCrops,
      invalidateBeds,
      planCache
    ]
  );

  return {
    effectiveCropsByBed,
    effectiveUnplacedByBed,
    created,
    removals,
    effectiveCorrections,
    pendingCount,
    hasChanges,
    ...operations,
    discardChanges,
    save
  };
}
