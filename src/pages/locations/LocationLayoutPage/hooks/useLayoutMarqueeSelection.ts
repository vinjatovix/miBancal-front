import { useCallback, useMemo } from 'react';
import type React from 'react';

import {
  LAYOUT_MODES,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import {
  computeGroupBoundingBox,
  computeMarqueeBox
} from '../../../../components/beds/visualizer/utils/selectionGeometry';
import { PLANTING_TOOLS } from '../../../../types/PlantInstance/brushSelectionTypes';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { restingState } from './interaction/layoutInteractionReducer';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import { useSelectedCropIds } from './interaction/useSelectedCropIds';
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

const SELECTING = restingState(LAYOUT_MODES.plants, {
  sowingTool: PLANTING_TOOLS.select
});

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
  readonly interaction?: LayoutInteraction;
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
  onAnnounceError,
  interaction: sharedInteraction
}: UseLayoutMarqueeSelectionParams) {
  const interaction = useSharedInteraction(sharedInteraction, SELECTING);
  const { selectedCropIds, setSelectedCropIds } =
    useSelectedCropIds(interaction);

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
  }, [setSelectedCropIds]);

  const dragBox = useMarqueeDragAndBox({
    interaction,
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

  const { marquee, groupDrag, resetDragAndMarquee } = dragBox;
  const groupDisplacement = groupDrag?.displacement ?? null;
  const marqueeBed = marquee ? (bedsById.get(marquee.bedId) ?? null) : null;

  const clearSelection = useCallback(() => {
    resetDragAndMarquee();
    setSelectedCropIds(new Set());
  }, [setSelectedCropIds, resetDragAndMarquee]);

  const toggleCropSelection = useCallback(
    (cropId: string) =>
      setSelectedCropIds((prev) =>
        toggleHole(prev, cropId, activeCrops, bedsById)
      ),
    [activeCrops, bedsById, setSelectedCropIds]
  );

  const selectCropIds = useCallback(
    (ids: ReadonlySet<string>) => setSelectedCropIds(ids),
    [setSelectedCropIds]
  );

  const selectSingleCrop = useCallback(
    (cropId: string | null) =>
      setSelectedCropIds(
        cropId ? expandToHoles([cropId], activeCrops, bedsById) : new Set()
      ),
    [activeCrops, bedsById, setSelectedCropIds]
  );

  const boundingBox = useMemo(
    () => offsetBoundingBox(baseBoundingBox, groupDisplacement),
    [baseBoundingBox, groupDisplacement]
  );

  const marqueeBox = useMemo(
    () => (marquee ? computeMarqueeBox(marquee.start, marquee.current) : null),
    [marquee]
  );

  const groupMovePreview = useMemo(
    () =>
      buildGroupMovePreview({
        groupDisplacement: groupDrag?.displacement ?? null,
        selectionBed: groupDrag
          ? (bedsById.get(groupDrag.bedId) ?? null)
          : null,
        cropsByBed,
        selectedCropIds: groupDrag?.cropIds ?? new Set()
      }),
    [groupDrag, bedsById, cropsByBed]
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
    checkDeletedLots,
    setSelectedCropIds
  ]);

  return {
    selectedCropIds,
    selectedCropCount: selectedCropIds.size,
    isMarqueeActive: marquee !== null,
    marqueeBed,
    marqueeBedId: marqueeBed?.id ?? null,
    marqueeBox,
    boundingBox,
    boundingBoxBedId: selectionBed?.id ?? marqueeBed?.id ?? activeBedId ?? null,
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
