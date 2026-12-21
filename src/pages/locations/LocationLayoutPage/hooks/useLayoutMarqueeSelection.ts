import { useCallback, useMemo, useState } from 'react';
import type React from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  computeGroupBoundingBox,
  computeMarqueeBox
} from '../../../../components/beds/visualizer/utils/selectionGeometry';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { CropMoveInput } from './useLayoutPlantingHistory';
import {
  buildGroupMovePreview,
  deleteSelectedCropsAction,
  duplicateSelectedCropsAction,
  offsetBoundingBox,
  resolveSelectionBed
} from './layoutSelectionActions';
import {
  expandToHoles,
  toggleHole
} from '../../../../shared/utils/sowingHole/holeSelection';
import { useDuplicatedLotCheck } from './useDuplicatedLotCheck';
import { useMarqueeDragAndBox } from './useMarqueeDragAndBox';

export interface UseLayoutMarqueeSelectionParams {
  readonly isEnabled: boolean;
  readonly beds: readonly ResolvedBed[];
  readonly bedsById: ReadonlyMap<string, ResolvedBed>;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly activeBedId: string | null;
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly moveHole?: (moves: readonly CropMoveInput[]) => void;
  readonly removeCrops: (ids: readonly string[]) => void;
  readonly onAnnounceError: (message: string) => void;
}

export function useLayoutMarqueeSelection({
  isEnabled,
  beds,
  bedsById,
  cropsByBed,
  activeBedId,
  addCrops,
  moveCrops,
  moveHole,
  removeCrops,
  onAnnounceError
}: UseLayoutMarqueeSelectionParams) {
  const [selectedCropIds, setSelectedCropIds] = useState<ReadonlySet<string>>(
    new Set()
  );

  const activeCrops = useMemo(
    () => [...cropsByBed.values()].flat(),
    [cropsByBed]
  );

  const baseBoundingBox = useMemo(
    () =>
      selectedCropIds.size > 0
        ? computeGroupBoundingBox(activeCrops, selectedCropIds)
        : null,
    [activeCrops, selectedCropIds]
  );

  const selectionBed = useMemo(
    () => resolveSelectionBed(beds, cropsByBed, selectedCropIds),
    [beds, cropsByBed, selectedCropIds]
  );

  const clearSelectionState = useCallback(() => {
    setSelectedCropIds(new Set());
  }, []);

  const dragBox = useMarqueeDragAndBox({
    isEnabled,
    beds,
    bedsById,
    cropsByBed,
    activeBedId,
    baseBoundingBox,
    selectionBed,
    selectedCropIds,
    setSelectedCropIds,
    moveCrops,
    moveHole,
    onAnnounceError,
    onClearSelection: clearSelectionState
  });

  const {
    startPoint,
    currentPoint,
    groupDisplacement,
    pressedDrag,
    resetDragAndMarquee
  } = dragBox;

  const clearSelection = useCallback(() => {
    setSelectedCropIds(new Set());
    resetDragAndMarquee();
  }, [resetDragAndMarquee]);

  const toggleCropSelection = useCallback(
    (cropId: string) =>
      setSelectedCropIds((prev) =>
        toggleHole(prev, cropId, activeCrops, bedsById)
      ),
    [activeCrops, bedsById]
  );

  const selectCropIds = useCallback((ids: ReadonlySet<string>) => {
    setSelectedCropIds(ids);
  }, []);

  const selectSingleCrop = useCallback(
    (cropId: string | null) =>
      setSelectedCropIds(
        cropId ? expandToHoles([cropId], activeCrops, bedsById) : new Set()
      ),
    [activeCrops, bedsById]
  );

  const boundingBox = useMemo(
    () => offsetBoundingBox(baseBoundingBox, groupDisplacement),
    [baseBoundingBox, groupDisplacement]
  );

  const marqueeBox = useMemo(
    () =>
      startPoint && currentPoint
        ? computeMarqueeBox(startPoint, currentPoint)
        : null,
    [startPoint, currentPoint]
  );

  const groupMovePreview = useMemo(
    () =>
      buildGroupMovePreview({
        groupDisplacement,
        selectionBed: pressedDrag?.bed ?? selectionBed,
        cropsByBed,
        selectedCropIds: pressedDrag?.cropIds ?? selectedCropIds
      }),
    [groupDisplacement, pressedDrag, selectionBed, cropsByBed, selectedCropIds]
  );

  const handleCropClick = useCallback(
    (event: React.MouseEvent, cropId: string) => {
      if (!isEnabled) return;
      event.stopPropagation();
      if (event.shiftKey) toggleCropSelection(cropId);
      else selectSingleCrop(cropId);
    },
    [isEnabled, toggleCropSelection, selectSingleCrop]
  );

  const deleteSelectedCrops = useCallback(() => {
    deleteSelectedCropsAction({
      selectedCropIds,
      activeCrops,
      removeCrops,
      clearSelection
    });
  }, [selectedCropIds, activeCrops, removeCrops, clearSelection]);

  const { checkDeletedLots } = useDuplicatedLotCheck();

  const duplicateSelectedCrops = useCallback(() => {
    const targetCrops = activeCrops.filter((c) => selectedCropIds.has(c.id));
    const hasLots = targetCrops.some((c) => Boolean(c.seedLotId));

    const performDuplicate = (deletedLotIds?: ReadonlySet<string>) => {
      const ids = duplicateSelectedCropsAction({
        selectedCropIds,
        activeCrops,
        beds,
        cropsByBed,
        addCrops,
        deletedLotIds
      });
      if (ids.length > 0) setSelectedCropIds(new Set(ids));
    };

    if (!hasLots) {
      performDuplicate();
      return;
    }

    void checkDeletedLots(targetCrops).then(performDuplicate);
  }, [
    selectedCropIds,
    activeCrops,
    beds,
    cropsByBed,
    addCrops,
    checkDeletedLots
  ]);

  return {
    selectedCropIds,
    selectedCropCount: selectedCropIds.size,
    isMarqueeActive: dragBox.isMarqueeActive,
    marqueeBed: dragBox.marqueeBed,
    marqueeBedId: dragBox.marqueeBed?.id ?? null,
    marqueeBox,
    boundingBox,
    boundingBoxBedId:
      selectionBed?.id ?? dragBox.marqueeBed?.id ?? activeBedId ?? null,
    selectionBed,
    groupMovePreview,
    handlePointerDown: dragBox.handlePointerDown,
    handlePointerMove: dragBox.handlePointerMove,
    handlePointerUp: dragBox.handlePointerUp,
    handleCropClick,
    selectSingleCrop,
    selectCropIds,
    toggleCropSelection,
    clearSelection,
    deleteSelectedCrops,
    duplicateSelectedCrops
  };
}
