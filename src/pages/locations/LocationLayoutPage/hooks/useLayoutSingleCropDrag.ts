import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  globalToBedLocal,
  isLocalPointInsideBed
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { pointerKind } from '../../../../components/beds/layout/utils/pointerThreshold';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  collisionAnnouncementKey,
  type StoredPlacementEvaluation
} from './layoutPlantingOperations';
import type { LayoutPlacementPreview } from './useLayoutPalettePlacement';

export interface UseLayoutSingleCropDragParams {
  readonly bedsById: ReadonlyMap<string, ResolvedBed>;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly evaluateStored: (
    bed: ResolvedBed,
    stored: Coordinates,
    vitalRadius: number,
    ignoreCropId?: string
  ) => StoredPlacementEvaluation;
  readonly moveCrop: (id: string, position: Coordinates) => void;
  readonly setPreview: (preview: LayoutPlacementPreview | null) => void;
  readonly onSelectSingleCrop: (cropId: string) => void;
  readonly onAnnounceError: (message: string) => void;
  readonly longPressMs?: number;
}

const DEFAULT_LONG_PRESS_MS = 300;

export function useLayoutSingleCropDrag({
  bedsById,
  cropsByBed,
  evaluateStored,
  moveCrop,
  setPreview,
  onSelectSingleCrop,
  onAnnounceError,
  longPressMs = DEFAULT_LONG_PRESS_MS
}: UseLayoutSingleCropDragParams) {
  const cropDragRef = useRef<{
    readonly cropId: string;
    readonly bedId: string;
  } | null>(null);
  const armedRef = useRef(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [draggingCropId, setDraggingCropId] = useState<string | null>(null);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const beginCropDrag = useCallback(
    (cropId: string, bedId: string, pointerType = 'mouse') => {
      cropDragRef.current = { cropId, bedId };
      onSelectSingleCrop(cropId);
      clearLongPress();
      if (pointerKind(pointerType) === 'mouse') {
        armedRef.current = true;
        setDraggingCropId(cropId);
        return;
      }
      armedRef.current = false;
      longPressTimerRef.current = setTimeout(() => {
        longPressTimerRef.current = null;
        armedRef.current = true;
        setDraggingCropId(cropId);
      }, longPressMs);
    },
    [onSelectSingleCrop, clearLongPress, longPressMs]
  );

  const moveCropDrag = useCallback(
    (global: Point) => {
      const drag = cropDragRef.current;
      if (!drag || !armedRef.current) return;
      const bed = bedsById.get(drag.bedId);
      if (!bed) return;
      const crops = cropsByBed.get(bed.id) ?? [];
      const crop = crops.find((item) => item.id === drag.cropId);
      if (!crop) return;
      const local = globalToBedLocal(bed, global);
      const evaluation = evaluateStored(bed, local, crop.vitalRadius, crop.id);
      setPreview({
        bedId: bed.id,
        local,
        vitalRadius: crop.vitalRadius,
        commonName: crop.commonName,
        hasCollision: evaluation.hasCollision,
        isOutOfBounds: evaluation.isOutOfBounds
      });
    },
    [bedsById, cropsByBed, evaluateStored, setPreview]
  );

  const endCropDrag = useCallback(
    (global: Point | null) => {
      const drag = cropDragRef.current;
      const wasArmed = armedRef.current;
      clearLongPress();
      armedRef.current = false;
      cropDragRef.current = null;
      setDraggingCropId(null);
      setPreview(null);
      if (!drag || !global || !wasArmed) return;
      const bed = bedsById.get(drag.bedId);
      if (!bed) return;
      const crops = cropsByBed.get(bed.id) ?? [];
      const crop = crops.find((item) => item.id === drag.cropId);
      if (!crop) return;
      const local = globalToBedLocal(bed, global);
      if (!isLocalPointInsideBed(bed, local)) return;
      if (local.x === crop.position.x && local.y === crop.position.y) return;
      const evaluation = evaluateStored(bed, local, crop.vitalRadius, crop.id);
      if (evaluation.isOutOfBounds) {
        onAnnounceError(t('bed.placement.announce_out_of_bounds'));
        return;
      }
      if (evaluation.hasCollision) {
        onAnnounceError(t(collisionAnnouncementKey(evaluation)));
        return;
      }
      moveCrop(crop.id, local);
    },
    [
      bedsById,
      cropsByBed,
      evaluateStored,
      moveCrop,
      setPreview,
      onAnnounceError,
      clearLongPress
    ]
  );

  const resetCropDrag = useCallback(() => {
    clearLongPress();
    armedRef.current = false;
    cropDragRef.current = null;
    setDraggingCropId(null);
  }, [clearLongPress]);

  useEffect(() => clearLongPress, [clearLongPress]);

  return {
    beginCropDrag,
    moveCropDrag,
    endCropDrag,
    resetCropDrag,
    draggingCropId
  };
}
