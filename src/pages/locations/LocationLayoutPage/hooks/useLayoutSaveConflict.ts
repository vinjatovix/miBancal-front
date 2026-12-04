import { useCallback, useMemo, useState } from 'react';

import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { findCrop, type SaveConflictMark } from './layoutSaveFailure';

type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;
type SaveConflictRole = NonNullable<CropPlacementItem['saveConflict']>;

function isStillOffending(
  crop: CropPlacementItem | undefined,
  mark: SaveConflictMark
): crop is CropPlacementItem {
  return (
    crop !== undefined &&
    crop.position.x === mark.position.x &&
    crop.position.y === mark.position.y &&
    crop.growthStatus === mark.growthStatus
  );
}

function markRoles(
  mark: SaveConflictMark
): ReadonlyMap<string, SaveConflictRole> {
  const roles = new Map<string, SaveConflictRole>();
  if (mark.collidingCropId) roles.set(mark.collidingCropId, 'colliding');
  roles.set(mark.cropId, 'offending');
  return roles;
}

function applySaveConflictMark(
  cropsByBed: CropsByBed,
  mark: SaveConflictMark | null
): CropsByBed {
  if (!mark || !isStillOffending(findCrop(cropsByBed, mark.cropId), mark)) {
    return cropsByBed;
  }
  const roles = markRoles(mark);
  const marked = new Map(cropsByBed);
  for (const [bedId, crops] of cropsByBed) {
    if (!crops.some((crop) => roles.has(crop.id))) continue;
    marked.set(
      bedId,
      crops.map((crop) => {
        const role = roles.get(crop.id);
        return role ? { ...crop, saveConflict: role } : crop;
      })
    );
  }
  return marked;
}

export function useLayoutSaveConflict(effectiveCropsByBed: CropsByBed) {
  const [mark, setMark] = useState<SaveConflictMark | null>(null);

  const markedCropsByBed = useMemo(
    () => applySaveConflictMark(effectiveCropsByBed, mark),
    [effectiveCropsByBed, mark]
  );

  const report = useCallback((next: SaveConflictMark | null) => {
    setMark(next);
  }, []);

  const clear = useCallback(() => {
    setMark(null);
  }, []);

  return { markedCropsByBed, report, clear };
}
