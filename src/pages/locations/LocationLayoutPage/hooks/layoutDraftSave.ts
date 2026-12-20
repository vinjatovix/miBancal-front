import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { SavePayload } from './layoutPlantingDraftPayload';
import {
  batchCreateCrops,
  batchRemoveCrops,
  batchUpdateCrops,
  persistPerBed
} from './layoutPlantingOperations';
import {
  classifyLayoutSaveError,
  type LayoutSaveResult
} from './layoutSaveFailure';

export interface LayoutDraftSaveDeps {
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly invalidateBeds: (bedIds: readonly string[]) => Promise<void>;
  readonly onSaved: () => void;
  readonly onFailed: (persistedIds: ReadonlySet<string>) => void;
}

export async function runLayoutDraftSave(
  payload: SavePayload,
  deps: LayoutDraftSaveDeps
): Promise<LayoutSaveResult> {
  const invalidateAll = () => deps.invalidateBeds([...payload.affectedBedIds]);
  const persistedIds = new Set<string>();
  const markPersisted = (items: readonly { readonly id: string }[]) => {
    for (const item of items) persistedIds.add(item.id);
  };
  try {
    await persistPerBed(payload.removalsByBed, batchRemoveCrops, markPersisted);
    await persistPerBed(payload.updatesByBed, batchUpdateCrops, markPersisted);
    await persistPerBed(
      payload.creationsByBed,
      (items, bedId) => batchCreateCrops(bedId, items),
      markPersisted,
      (item) => item.holeId
    );
    await invalidateAll();
    deps.onSaved();
    return { kind: 'ok' };
  } catch (error) {
    await invalidateAll();
    deps.onFailed(persistedIds);
    return classifyLayoutSaveError(
      error,
      deps.effectiveCropsByBed,
      payload.removalsByBed
    );
  }
}
