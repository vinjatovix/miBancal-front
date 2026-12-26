import type { PlantInstanceResponse } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { SavePayload } from './layoutPlantingDraftPayload';
import type { CropRemovalItem } from './layoutPlantingDraftRemovals';
import type { PersistedChanges } from './usePlantingDraftState';
import {
  batchCreateCrops,
  batchRemoveCrops,
  batchUpdateCrops,
  persistPerBed,
  type BatchCropUpdateInput
} from './layoutPlantingOperations';
import {
  classifyLayoutSaveError,
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveResult
} from './layoutSaveFailure';

export interface LayoutDraftSaveDeps {
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly storeUpdatedCrops: (crops: readonly PlantInstanceResponse[]) => void;
  readonly invalidateBeds: (bedIds: readonly string[]) => Promise<void>;
  readonly onSaved: () => void;
  readonly onFailed: (persisted: PersistedChanges) => void;
  readonly findCropName: (id: string) => string | undefined;
}

function withSavedVersions(
  removals: readonly CropRemovalItem[],
  versions: ReadonlyMap<string, number>
): readonly CropRemovalItem[] {
  return removals.map((item) => ({
    ...item,
    crop: {
      ...item.crop,
      version: versions.get(item.id) ?? item.crop.version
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

export async function runLayoutDraftSave(
  payload: SavePayload,
  deps: LayoutDraftSaveDeps
): Promise<LayoutSaveResult> {
  const invalidateAll = () => deps.invalidateBeds([...payload.affectedBedIds]);
  const correctedIds = new Set<string>();
  const resolvedIds = new Set<string>();
  const markResolved = addIdsTo(resolvedIds);
  const savedVersions = new Map<string, number>();
  const updateCrops = async (items: readonly BatchCropUpdateInput[]) => {
    const updated = await batchUpdateCrops(items);
    for (const { id, version } of updated) savedVersions.set(id, version);
    deps.storeUpdatedCrops(updated);
  };
  try {
    await persistPerBed(
      payload.retiredCorrectionsByBed,
      updateCrops,
      addIdsTo(correctedIds)
    );
    await persistPerBed(
      payload.removalsByBed,
      (items) => batchRemoveCrops(withSavedVersions(items, savedVersions)),
      markResolved
    );
    await persistPerBed(payload.updatesByBed, updateCrops, markResolved);
    await persistPerBed(
      payload.creationsByBed,
      (items, bedId) => batchCreateCrops(bedId, items),
      markResolved,
      (item) => item.holeId
    );
    await invalidateAll();
    deps.onSaved();
    return { kind: LAYOUT_SAVE_RESULTS.ok };
  } catch (error) {
    await invalidateAll();
    deps.onFailed({ resolvedIds, correctedIds });
    return classifyLayoutSaveError(
      error,
      deps.effectiveCropsByBed,
      payload.removalsByBed,
      deps.findCropName,
      correctedLotsOf(payload)
    );
  }
}
