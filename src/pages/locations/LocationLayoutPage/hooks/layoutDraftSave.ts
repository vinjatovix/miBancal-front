import type { PlantInstanceResponse } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { ConfirmedCrops } from './confirmedCrops';
import { LAYOUT_RELOADS, type LayoutReload } from './layoutReload';
import type {
  PersistedChanges,
  SavePayload
} from './layoutPlantingDraftPayload';
import type { CropRemovalItem } from './layoutPlantingDraftRemovals';
import {
  batchCreateCrops,
  batchRemoveCrops,
  batchUpdateCrops,
  persistPerBed,
  type BatchCreateCropItem,
  type BatchCropUpdateInput
} from './layoutPlantingOperations';
import {
  classifyLayoutSaveError,
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveResult
} from './layoutSaveFailure';

export interface FailedSaveRemainder {
  readonly isSettled: boolean;
  readonly isAnyOverruled: boolean;
  readonly isPartlySaved: boolean;
  readonly remainingCount: number;
}

export interface LayoutDraftSaveDeps {
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly isAnyLeftOut: boolean;
  readonly storeUpdatedCrops: (crops: readonly PlantInstanceResponse[]) => void;
  readonly storeConfirmed: (confirmed: ConfirmedCrops) => void;
  readonly reloadBeds: (bedIds: readonly string[]) => Promise<LayoutReload>;
  readonly onConfirmed: () => void;
  readonly onSaved: (reload: LayoutReload) => void;
  readonly onCreationsSent: (items: readonly BatchCreateCropItem[]) => void;
  readonly onFailed: (
    persisted: PersistedChanges,
    reload: LayoutReload
  ) => FailedSaveRemainder;
  readonly findCropName: (id: string) => string | undefined;
}

function withSavedVersions(
  removals: readonly CropRemovalItem[],
  saved: ReadonlyMap<string, Pick<PlantInstanceResponse, 'version'>>
): readonly CropRemovalItem[] {
  return removals.map((item) => ({
    ...item,
    crop: {
      ...item.crop,
      version: saved.get(item.id)?.version ?? item.crop.version
    }
  }));
}

function correctedLotsOf({
  retiredCorrectionsByBed,
  updatesByBed
}: SavePayload): ReadonlyMap<string, string> {
  const updates = [
    ...retiredCorrectionsByBed.values(),
    ...updatesByBed.values()
  ].flat();
  return new Map(
    updates.flatMap(({ id, seedLotId }) => (seedLotId ? [[id, seedLotId]] : []))
  );
}

function addIdsTo(ids: Set<string>) {
  return (items: readonly { readonly id: string }[]) => {
    for (const item of items) ids.add(item.id);
  };
}

async function showConfirmed(
  confirmed: ConfirmedCrops,
  affectedBedIds: ReadonlySet<string>,
  { storeConfirmed, reloadBeds }: LayoutDraftSaveDeps
): Promise<LayoutReload> {
  if (affectedBedIds.size === 0) return LAYOUT_RELOADS.refreshed;
  try {
    storeConfirmed(confirmed);
    return await reloadBeds([...affectedBedIds]);
  } catch {
    return LAYOUT_RELOADS.missing;
  }
}

function savedResult(reload: LayoutReload): LayoutSaveResult {
  return {
    kind: LAYOUT_SAVE_RESULTS.ok,
    ...(reload === LAYOUT_RELOADS.missing && { isPlanOutdated: true })
  };
}

export async function runLayoutDraftSave(
  payload: SavePayload,
  deps: LayoutDraftSaveDeps
): Promise<LayoutSaveResult> {
  const correctedIds = new Set<string>();
  const resolvedIds = new Set<string>();
  const markResolved = addIdsTo(resolvedIds);
  const removedIds = new Set<string>();
  const saved = new Map<string, PlantInstanceResponse>();
  const keepSaved = (crops: readonly PlantInstanceResponse[]) => {
    for (const crop of crops) saved.set(crop.id, crop);
  };
  const updateCrops = async (items: readonly BatchCropUpdateInput[]) => {
    const updated = await batchUpdateCrops(items);
    keepSaved(updated);
    deps.storeUpdatedCrops(updated);
  };
  const showSaved = () =>
    showConfirmed(
      { saved: [...saved.values()], removedIds },
      payload.affectedBedIds,
      deps
    );
  try {
    await persistPerBed(
      payload.retiredCorrectionsByBed,
      updateCrops,
      addIdsTo(correctedIds)
    );
    await persistPerBed(
      payload.removalsByBed,
      (items) => batchRemoveCrops(withSavedVersions(items, saved)),
      (items) => {
        markResolved(items);
        addIdsTo(removedIds)(items);
      }
    );
    await persistPerBed(payload.updatesByBed, updateCrops, markResolved);
    await persistPerBed(
      payload.creationsByBed,
      async (items, bedId) => {
        deps.onCreationsSent(items);
        keepSaved(await batchCreateCrops(bedId, items));
      },
      markResolved,
      (item) => item.holeId
    );
  } catch (error) {
    const { isSettled, isAnyOverruled, isPartlySaved, remainingCount } =
      deps.onFailed({ resolvedIds, correctedIds }, await showSaved());
    if (isSettled)
      return {
        kind: isAnyOverruled
          ? LAYOUT_SAVE_RESULTS.changedElsewhere
          : LAYOUT_SAVE_RESULTS.ok
      };
    return {
      ...classifyLayoutSaveError(
        error,
        deps.effectiveCropsByBed,
        payload.removalsByBed,
        deps.findCropName,
        correctedLotsOf(payload)
      ),
      ...(isPartlySaved && { remainingCount })
    };
  }
  deps.onConfirmed();
  const reload = await showSaved();
  deps.onSaved(reload);
  return deps.isAnyLeftOut
    ? { kind: LAYOUT_SAVE_RESULTS.changedElsewhere }
    : savedResult(reload);
}
