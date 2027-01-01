import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';

import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  LOSS_CAUSES,
  useLostCorrectionsNotice
} from './cropDetails/useLostCorrectionsNotice';
import { isPlanLocked } from './interaction/planSaving';
import { SAVE_PHASES } from './interaction/savePhases';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import type { BatchCreateCropItem } from './layoutPlantingOperations';
import {
  reconcilePlantingDraft,
  type PlantingChanges,
  type ServerCropState
} from './plantingDraftReconciliation';
import type { LayoutPlanCache, PlanBedCrops } from './useLayoutPlanCache';

type ServerCropsByBed = ReadonlyMap<
  string,
  readonly (ServerCropState & { readonly id: string })[]
>;

export interface UsePlantingReconciliationParams {
  readonly changes: PlantingChanges;
  readonly replaceChanges: (changes: PlantingChanges) => void;
  readonly serverById: ReadonlyMap<string, UnplacedCrop>;
  readonly planCache: LayoutPlanCache;
  readonly areCropsLoaded: boolean;
  readonly interaction: Pick<LayoutInteraction, 'state'>;
}

export interface PlantingReconciliation {
  readonly rememberSent: (items: readonly BatchCreateCropItem[]) => void;
  readonly forgetSent: () => void;
  readonly reconcileWithReload: (pending: PlantingChanges) => ReloadedPlanting;
}

export interface ReloadedPlanting {
  readonly kept: PlantingChanges;
  readonly isAnyOverruled: boolean;
  readonly isOnServer: (cropId: string) => boolean;
}

const WITHOUT_PLAN = {
  placed: new Map(),
  unplacedBedIds: new Set()
} satisfies PlanBedCrops;

export function withEverythingPending(
  pending: PlantingChanges
): ReloadedPlanting {
  return { kept: pending, isAnyOverruled: false, isOnServer: () => true };
}

function cropsByBedOf(
  serverById: ReadonlyMap<string, UnplacedCrop>
): ServerCropsByBed {
  const byBed = new Map<string, UnplacedCrop[]>();
  for (const crop of serverById.values())
    byBed.set(crop.bedId, [...(byBed.get(crop.bedId) ?? []), crop]);
  return byBed;
}

function indexCrops(
  ...sources: readonly ServerCropsByBed[]
): ReadonlyMap<string, ServerCropState> {
  return new Map(
    [...new Map(sources.flatMap((source) => [...source])).values()]
      .flat()
      .map((crop) => [crop.id, crop])
  );
}

export function usePlantingReconciliation({
  changes,
  replaceChanges,
  serverById,
  planCache,
  areCropsLoaded,
  interaction
}: UsePlantingReconciliationParams): PlantingReconciliation {
  const notifyLost = useLostCorrectionsNotice(LOSS_CAUSES.alreadySaved);
  const sentRef = useRef(new Map<string, BatchCreateCropItem>());
  const lastSeenRef = useRef<ServerCropsByBed>(new Map());
  const { state } = interaction;
  const isLocked = isPlanLocked(state);
  const isUpToDate = state.saving === SAVE_PHASES.idle;
  const shownByBed = useMemo<ServerCropsByBed>(
    () => cropsByBedOf(serverById),
    [serverById]
  );

  const cropsOnUnplacedBeds = useCallback(
    ({ unplacedBedIds }: PlanBedCrops): ServerCropsByBed =>
      new Map(
        [...lastSeenRef.current].filter(([bedId]) => unplacedBedIds.has(bedId))
      ),
    []
  );

  useLayoutEffect(() => {
    lastSeenRef.current = new Map([...lastSeenRef.current, ...shownByBed]);
  }, [shownByBed]);

  useLayoutEffect(() => {
    if (isLocked || !areCropsLoaded) return;
    const plan = planCache.bedCrops() ?? WITHOUT_PLAN;
    const server = indexCrops(
      cropsOnUnplacedBeds(plan),
      plan.placed,
      shownByBed
    );
    const { kept, lost } = reconcilePlantingDraft(
      changes,
      server,
      sentRef.current
    );
    if (kept !== changes) replaceChanges(kept);
    notifyLost(lost);
    if (!isUpToDate) return;
    for (const id of sentRef.current.keys())
      if (!server.has(id)) sentRef.current.delete(id);
  }, [
    isLocked,
    isUpToDate,
    areCropsLoaded,
    changes,
    shownByBed,
    planCache,
    cropsOnUnplacedBeds,
    replaceChanges,
    notifyLost
  ]);

  const reconcileWithReload = useCallback(
    (pending: PlantingChanges) => {
      const reloaded = planCache.bedCrops();
      if (!reloaded) return withEverythingPending(pending);
      const server = indexCrops(cropsOnUnplacedBeds(reloaded), reloaded.placed);
      const { kept, lost, isAnyOverruled } = reconcilePlantingDraft(
        pending,
        server,
        sentRef.current
      );
      notifyLost(lost);
      return {
        kept,
        isAnyOverruled,
        isOnServer: (id: string) => server.has(id)
      };
    },
    [planCache, cropsOnUnplacedBeds, notifyLost]
  );

  return useMemo(
    () => ({
      rememberSent: (items) => {
        for (const item of items)
          if (!sentRef.current.has(item.id)) sentRef.current.set(item.id, item);
      },
      forgetSent: () => sentRef.current.clear(),
      reconcileWithReload
    }),
    [reconcileWithReload]
  );
}
