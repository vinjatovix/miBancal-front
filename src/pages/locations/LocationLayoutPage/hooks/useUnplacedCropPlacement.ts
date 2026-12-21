import { useCallback, useMemo, useState } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { t } from '../../../../i18n/core/t';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { findCropById } from './layoutHistoryCrops';
import {
  collisionAnnouncementKey,
  evaluateStoredPlacement
} from './layoutPlantingOperations';
import type { LayoutPlacementPreview } from './useLayoutPalettePlacement';
import type { UnplacedPlacement } from './useLayoutEditHistory';

export interface UseUnplacedCropPlacementParams {
  readonly beds: readonly ResolvedBed[];
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly effectiveUnplacedByBed: ReadonlyMap<string, readonly UnplacedCrop[]>;
  readonly placeUnplaced: (placements: readonly UnplacedPlacement[]) => void;
  readonly onAnnounceError: (message: string) => void;
}

function buildPreview(
  bed: ResolvedBed,
  local: Point,
  crop: UnplacedCrop,
  crops: readonly CropPlacementItem[]
): LayoutPlacementPreview {
  const evaluation = evaluateStoredPlacement(
    bed,
    local,
    crop.vitalRadius,
    crops
  );
  return {
    bedId: bed.id,
    local,
    vitalRadius: crop.vitalRadius,
    commonName: crop.commonName,
    hasCollision: evaluation.hasCollision,
    isOutOfBounds: evaluation.isOutOfBounds
  };
}

function failureMessage(preview: LayoutPlacementPreview): string | null {
  if (preview.isOutOfBounds) return t('bed.placement.announce_out_of_bounds');
  if (!preview.hasCollision) return null;
  return t(
    collisionAnnouncementKey({
      hasCollision: true,
      isOutOfBounds: false,
      isSamePosition: false
    })
  );
}

export function useUnplacedCropPlacement({
  beds,
  effectiveCropsByBed,
  effectiveUnplacedByBed,
  placeUnplaced,
  onAnnounceError
}: UseUnplacedCropPlacementParams) {
  const [activeCropId, setActiveCropId] = useState<string | null>(null);
  const [preview, setPreview] = useState<LayoutPlacementPreview | null>(null);
  const [pointerLocal, setPointerLocal] = useState<Point | null>(null);

  const activeCrop = useMemo(
    () =>
      activeCropId === null
        ? null
        : findCropById(effectiveUnplacedByBed, activeCropId),
    [activeCropId, effectiveUnplacedByBed]
  );
  const activeBed = beds.find((bed) => bed.id === activeCrop?.bedId) ?? null;

  const previewAt = useCallback(
    (bed: ResolvedBed, local: Point, crop: UnplacedCrop) =>
      buildPreview(bed, local, crop, effectiveCropsByBed.get(bed.id) ?? []),
    [effectiveCropsByBed]
  );

  const start = useCallback(
    (cropId: string) => {
      const crop = findCropById(effectiveUnplacedByBed, cropId);
      const bed = beds.find((candidate) => candidate.id === crop?.bedId);
      if (!crop || !bed) return;
      setActiveCropId(cropId);
      setPreview(previewAt(bed, { x: bed.width / 2, y: bed.height / 2 }, crop));
    },
    [beds, effectiveUnplacedByBed, previewAt]
  );

  const cancel = useCallback(() => {
    setActiveCropId(null);
    setPreview(null);
    setPointerLocal(null);
  }, []);

  const localIn = useCallback(
    (global: Point): Point | null => {
      if (!activeBed) return null;
      const bed = findBedAtPoint(beds, global);
      return bed?.id === activeBed.id ? globalToBedLocal(bed, global) : null;
    },
    [beds, activeBed]
  );

  const hover = useCallback(
    (global: Point) => {
      const local = localIn(global);
      setPointerLocal(local);
      if (local && activeBed && activeCrop) {
        setPreview(previewAt(activeBed, local, activeCrop));
      }
    },
    [localIn, activeBed, activeCrop, previewAt]
  );

  const placeAt = useCallback(
    (local: Point | null) => {
      if (!local || !activeBed || !activeCrop) return;
      const target = previewAt(activeBed, local, activeCrop);
      const message = failureMessage(target);
      if (message) {
        setPreview(target);
        onAnnounceError(message);
        return;
      }
      placeUnplaced([{ cropId: activeCrop.id, position: local }]);
      cancel();
    },
    [activeBed, activeCrop, previewAt, onAnnounceError, placeUnplaced, cancel]
  );

  const tap = useCallback(
    (global: Point) => placeAt(localIn(global)),
    [placeAt, localIn]
  );

  const release = useCallback(() => {
    placeAt(pointerLocal);
    setPointerLocal(null);
  }, [placeAt, pointerLocal]);

  return {
    activeCropId: activeCrop ? activeCropId : null,
    activeBedId: activeBed?.id ?? null,
    preview: activeCrop ? preview : null,
    isPlacing: activeCrop !== null,
    start,
    cancel,
    hover,
    tap,
    release
  };
}
