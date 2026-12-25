import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { SavePayload } from './layoutPlantingDraftPayload';
import type { CropRemovalItem } from './layoutPlantingDraftRemovals';
import type { PersistedChanges } from './usePlantingDraftState';
import {
  batchCreateCrops,
  batchRemoveCrops,
  batchUpdateCrops,
  persistPerBed,
  type CropVersions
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
  readonly invalidateBeds: (bedIds: readonly string[]) => Promise<void>;
  readonly onSaved: () => void;
  readonly onFailed: (persisted: PersistedChanges) => void;
  readonly findCropName: (id: string) => string | undefined;
}

function withSavedVersions(
  removals: readonly CropRemovalItem[],
  versions: CropVersions
): readonly CropRemovalItem[] {
  return removals.map((item) => ({
    ...item,
    crop: {
      ...item.crop,
      version: versions.get(item.id) ?? item.crop.version
    }
  }));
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
  try {
    await persistPerBed(
      payload.retiredCorrectionsByBed,
      async (items) => {
        const versions = await batchUpdateCrops(items);
        for (const [id, version] of versions) savedVersions.set(id, version);
      },
      addIdsTo(correctedIds)
    );
    await persistPerBed(
      payload.removalsByBed,
      (items) => batchRemoveCrops(withSavedVersions(items, savedVersions)),
      markResolved
    );
    await persistPerBed(payload.updatesByBed, batchUpdateCrops, markResolved);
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
      deps.findCropName
    );
  }
}
