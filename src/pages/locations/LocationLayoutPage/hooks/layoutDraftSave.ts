import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { SavePayload } from './layoutPlantingDraftPayload';
import {
  batchCreateCrops,
  batchDeleteCrops,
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
  readonly invalidateBed: (bedId: string) => Promise<void>;
  readonly onSaved: () => void;
  readonly onFailed: (persistedIds: ReadonlySet<string>) => void;
}

export async function runLayoutDraftSave(
  payload: SavePayload,
  deps: LayoutDraftSaveDeps
): Promise<LayoutSaveResult> {
  const invalidateAll = () =>
    Promise.all(
      Array.from(payload.affectedBedIds, (bedId) => deps.invalidateBed(bedId))
    );
  const persistedIds = new Set<string>();
  const markPersisted = (items: readonly { readonly id: string }[]) => {
    for (const item of items) persistedIds.add(item.id);
  };
  try {
    await persistPerBed(
      payload.deletionsByBed,
      batchDeleteCrops,
      markPersisted
    );
    await persistPerBed(payload.movesByBed, batchUpdateCrops, markPersisted);
    await persistPerBed(
      payload.creationsByBed,
      (items, bedId) => batchCreateCrops(bedId, items),
      markPersisted
    );
    await invalidateAll();
    deps.onSaved();
    return { kind: 'ok' };
  } catch (error) {
    await invalidateAll();
    deps.onFailed(persistedIds);
    return classifyLayoutSaveError(error, deps.effectiveCropsByBed);
  }
}
