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
  LayoutCreateInput,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { PLAN_ACTIONS } from './cropDetails/planActions';
import type { SelectedCropDetails } from './cropDetails/selectedCropDetails';
import { bedIdByCropOf } from './interaction/oneBedSelection';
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
  resolveSelectionBed
} from './layoutSelectionActions';
import {
  expandToHoles,
  toggleHole
} from '../../../../shared/utils/sowingHole/holeSelection';
import { useCropDuplication } from './useCropDuplication';
import { useMarqueeDragAndBox } from './useMarqueeDragAndBox';
import { useSelectionRequest, type SelectionHold } from './useSelectionRequest';

const NO_UNPLACED: ReadonlyMap<string, readonly UnplacedCrop[]> = new Map();

const SELECTING = restingState(LAYOUT_MODES.plants, {
  sowingTool: PLANTING_TOOLS.select
});

export interface UseLayoutMarqueeSelectionParams {
  readonly isEnabled: boolean;
  readonly beds: readonly ResolvedBed[];
  readonly bedsById: ReadonlyMap<string, ResolvedBed>;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed?: ReadonlyMap<string, readonly UnplacedCrop[]>;
  readonly activeBedId: string | null;
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly moveHole?: (moves: readonly CropMoveInput[]) => void;
  readonly removeCrops: (ids: readonly string[]) => void;
  readonly onAnnounceError: (message: string) => void;
  readonly interaction?: LayoutInteraction;
  readonly hold?: SelectionHold;
  readonly cropDetails?: SelectedCropDetails;
}

export function useLayoutMarqueeSelection({
  isEnabled,
  beds,
  bedsById,
  cropsByBed,
  unplacedByBed = NO_UNPLACED,
  activeBedId,
  addCrops,
  moveCrops,
  moveHole,
  removeCrops,
  onAnnounceError,
  interaction: sharedInteraction,
  hold,
  cropDetails
}: UseLayoutMarqueeSelectionParams) {
  const interaction = useSharedInteraction(sharedInteraction, SELECTING);
  const bedIdByCrop = useMemo(
    () => bedIdByCropOf(cropsByBed, unplacedByBed),
    [cropsByBed, unplacedByBed]
  );
  const { selectedCropIds, setSelectedCropIds } = useSelectedCropIds(
    interaction,
    bedIdByCrop
  );
  const requestSelection = useSelectionRequest(
    interaction,
    setSelectedCropIds,
    hold
  );

  const activeCrops = useMemo(
    () => [...cropsByBed.values()].flat(),
    [cropsByBed]
  );

  const selectionBed = useMemo(
    () => resolveSelectionBed(beds, cropsByBed, selectedCropIds),
    [beds, cropsByBed, selectedCropIds]
  );
  const selectionBedId = selectionBed?.id ?? null;

  const selectionBox = useMemo(
    () =>
      selectionBedId === null
        ? null
        : computeGroupBoundingBox(
            cropsByBed.get(selectionBedId) ?? [],
            selectedCropIds
          ),
    [cropsByBed, selectionBedId, selectedCropIds]
  );

  const heldMove = useCallback(
    (move: (moves: readonly CropMoveInput[]) => void) =>
      (moves: readonly CropMoveInput[]) => {
        if (!hold?.isHeld) move(moves);
        else {
          hold.request({
            kind: PLAN_ACTIONS.moveCrops,
            move: () => move(moves)
          });
        }
      },
    [hold]
  );

  const dragBox = useMarqueeDragAndBox({
    interaction,
    isEnabled,
    beds,
    bedsById,
    cropsByBed,
    activeBedId,
    selectionBox,
    selectionBed,
    selectedCropIds,
    setSelectedCropIds,
    moveCrops: heldMove(moveCrops),
    moveHole: moveHole && heldMove(moveHole),
    onAnnounceError,
    requestSelection,
    isSelectionHeld: hold?.isHeld ?? false
  });

  const { marquee, groupDrag, resetDragAndMarquee } = dragBox;
  const marqueeBed = marquee ? (bedsById.get(marquee.bedId) ?? null) : null;

  const clearSelection = useCallback(() => {
    resetDragAndMarquee();
    setSelectedCropIds(new Set());
  }, [setSelectedCropIds, resetDragAndMarquee]);

  const toggleCropSelection = useCallback(
    (cropId: string) =>
      requestSelection((prev) =>
        toggleHole(prev, cropId, activeCrops, bedsById)
      ),
    [activeCrops, bedsById, requestSelection]
  );

  const selectCropIds = useCallback(
    (ids: ReadonlySet<string>) => setSelectedCropIds(ids),
    [setSelectedCropIds]
  );

  const selectSingleCrop = useCallback(
    (cropId: string | null) =>
      requestSelection(
        cropId ? expandToHoles([cropId], activeCrops, bedsById) : new Set()
      ),
    [activeCrops, bedsById, requestSelection]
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

  const duplicateSelectedCrops = useCropDuplication({
    selectedCropIds,
    setSelectedCropIds,
    activeCrops,
    beds,
    cropsByBed,
    addCrops,
    cropDetails
  });

  return {
    selectedCropIds,
    selectedCropCount: selectedCropIds.size,
    isMarqueeActive: marquee !== null,
    marqueeBed,
    marqueeBedId: marqueeBed?.id ?? null,
    marqueeBox,
    selectionBox,
    selectionBedId,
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
