import type {
  CropPlacementItem,
  CropRemoval,
  CropRemovals,
  CropRetirement
} from '../../../../types/PlantInstance/plantPlacementTypes';

export interface CropRemovalItem {
  readonly id: string;
  readonly crop: CropPlacementItem;
  readonly removal: CropRemoval;
}

export const MISTAKE_REMOVAL: CropRemoval = { reason: 'mistake' };

export function isCropRetirement(
  removal: CropRemoval
): removal is CropRetirement {
  return removal.reason !== 'mistake';
}

export function applyRemovals(
  removals: CropRemovals,
  ids: readonly string[],
  removal: CropRemoval,
  createdIds: ReadonlySet<string>
): CropRemovals {
  const next = new Map(removals);
  for (const id of ids) if (!createdIds.has(id)) next.set(id, removal);
  return next;
}

export function withoutRemovals(
  removals: CropRemovals,
  ids: Iterable<string>
): CropRemovals {
  const next = new Map(removals);
  let changed = false;
  for (const id of ids) changed = next.delete(id) || changed;
  return changed ? next : removals;
}
