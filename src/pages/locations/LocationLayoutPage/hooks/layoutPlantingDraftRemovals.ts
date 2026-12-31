import { CROP_END_REASONS } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropRemoval,
  CropRemovals,
  CropRetirement,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';

export interface CropRemovalItem {
  readonly id: string;
  readonly crop: UnplacedCrop;
  readonly removal: CropRemoval;
}

export const MISTAKE_REMOVAL: CropRemoval = {
  reason: CROP_END_REASONS.mistake
};

export function hasEndDay(removal: CropRemoval): removal is CropRetirement {
  return 'endedAt' in removal;
}

export function isRemovedByMistake(
  removals: CropRemovals,
  id: string
): boolean {
  return removals.get(id)?.reason === MISTAKE_REMOVAL.reason;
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
