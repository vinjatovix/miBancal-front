import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { useAuth } from '../../../../shared/auth/useAuth';
import { TOAST_VARIANTS } from '../../../../shared/toast/toastStore';
import { useToast } from '../../../../shared/toast/useToast';
import { PLANTING_TOOLS } from '../../../../types/PlantInstance/brushSelectionTypes';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import { RESTING_BRUSH_STATE } from './interaction/layoutInteractionReducer';
import { chosenPlantOf, draggedPlantOf } from './interaction/interactionView';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import { useSowingTaskControls } from './interaction/useSowingTaskControls';
import { useSowingTool } from './interaction/useSowingTool';
import { sowsOnePlantPerTap } from './sowingSurfaces';
import { invalidateSavedBeds } from './layoutBedInvalidation';
import { useAssociationPreviewCrops } from './useAssociationPreviewCrops';
import { useDeleteWithUnplaced } from './useDeleteWithUnplaced';
import { useHoleSowing } from './useHoleSowing';
import { useLayoutBrushPlacement } from './useLayoutBrushPlacement';
import { useLayoutCursorPreview } from './useLayoutCursorPreview';
import { resolveHoleSelection } from '../../../../shared/utils/sowingHole/holeSelection';
import { useLayoutMarqueeSelection } from './useLayoutMarqueeSelection';
import { useLayoutPalettePlacement } from './useLayoutPalettePlacement';
import { useLayoutPlantingDraft } from './useLayoutPlantingDraft';
import { useLayoutPlantingHistory } from './useLayoutPlantingHistory';
import { useLayoutSelectedCropsState } from './useLayoutSelectedCropsState';
import { useSeedLotCorrection } from './useSeedLotCorrection';
import { useLayoutSaveActions } from './useLayoutSaveActions';
import { useLayoutSingleCropDrag } from './useLayoutSingleCropDrag';
import { useStoredPlacementEvaluation } from './useStoredPlacementEvaluation';

export interface UseLayoutPlantPlacementParams {
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed?: ReadonlyMap<string, readonly UnplacedCrop[]>;
  readonly activeBedId?: string | null;
  readonly interaction?: LayoutInteraction;
}

export function useLayoutPlantPlacement({
  beds,
  cropsByBed,
  unplacedByBed,
  activeBedId = null,
  interaction: sharedInteraction
}: UseLayoutPlantPlacementParams) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();
  const { showSuccessToast, showErrorToast, showToast } = useToast();

  const interaction = useSharedInteraction(
    sharedInteraction,
    RESTING_BRUSH_STATE
  );
  const { toolMode, setToolMode: chooseTool } = useSowingTool(interaction);

  const bedsById = useMemo(() => new Map(beds.map((b) => [b.id, b])), [beds]);

  const invalidateBeds = useCallback(
    (bedIds: readonly string[]) =>
      invalidateSavedBeds(queryClient, userId, bedIds),
    [queryClient, userId]
  );

  const draft = useLayoutPlantingDraft({
    cropsByBed,
    unplacedByBed,
    invalidateBeds,
    bedsById
  });
  const { effectiveCropsByBed, effectiveUnplacedByBed } = draft;

  const evaluateStored = useStoredPlacementEvaluation(effectiveCropsByBed);

  const history = useLayoutPlantingHistory(
    draft,
    effectiveCropsByBed,
    effectiveUnplacedByBed
  );
  const announceError = useCallback(
    (msg: string) => showErrorToast(null, msg),
    [showErrorToast]
  );

  const marquee = useLayoutMarqueeSelection({
    isEnabled: toolMode === PLANTING_TOOLS.select,
    beds,
    bedsById,
    cropsByBed: effectiveCropsByBed,
    activeBedId,
    addCrops: history.addCrops,
    moveCrops: history.moveCrops,
    moveHole: history.moveHole,
    removeCrops: history.removeCrops,
    onAnnounceError: announceError,
    interaction
  });

  const holeSowing = useHoleSowing({
    addCrops: history.addCrops,
    onAnnounceError: announceError,
    cropsByBed: effectiveCropsByBed,
    plantId: chosenPlantOf(interaction.state)?.id ?? null,
    draggedPlantId: draggedPlantOf(interaction.state)?.id ?? null
  });

  const palette = useLayoutPalettePlacement({
    beds,
    evaluateStored,
    addCrop: history.addCrop,
    placeHole: holeSowing.placeHole,
    onAnnounceError: announceError,
    onClearSelection: marquee.clearSelection,
    interaction
  });

  const brush = useLayoutBrushPlacement({
    isEnabled: toolMode === PLANTING_TOOLS.brush,
    beds,
    cropsByBed: effectiveCropsByBed,
    activePlant: palette.activePlant,
    activeBedId,
    onAnnounceSuccess: (msg) => showSuccessToast(msg),
    onAnnounceWarning: (msg) =>
      showToast({ message: msg, variant: TOAST_VARIANTS.warning }),
    onAnnounceError: announceError,
    addCrops: history.addCrops,
    placeHole: holeSowing.placeHole,
    interaction
  });

  const cropDrag = useLayoutSingleCropDrag({
    bedsById,
    cropsByBed: effectiveCropsByBed,
    evaluateStored,
    moveCrop: history.moveCrop,
    moveHole: history.moveHole,
    setPreview: palette.setPreview,
    onSelectSingleCrop: marquee.selectSingleCrop,
    onAnnounceError: announceError,
    interaction
  });

  const cursor = useLayoutCursorPreview(
    { toolMode, beds, activeBedId, cropsByBed: effectiveCropsByBed },
    { brush, palette, holeSowing, marquee }
  );

  const { setToolMode, endTasks } = useSowingTaskControls({
    interaction,
    chooseTool,
    cancelCropPress: cropDrag.resetCropDrag
  });

  const { associationCropsByBed } = useAssociationPreviewCrops({
    effectiveCropsByBed,
    draggingCropId: cropDrag.draggingCropId,
    palettePreview: palette.preview,
    groupMovePreview: marquee.groupMovePreview,
    activePlant: palette.activePlant,
    isBrushDrawing: brush.isDrawing,
    brushStrokeBedId: brush.strokeBedId,
    brushCandidates: brush.candidates,
    cursorPreview: cursor.preview
  });

  const selection = useLayoutSelectedCropsState({
    selectedCropIds: marquee.selectedCropIds,
    effectiveCropsByBed,
    effectiveUnplacedByBed,
    changeCropsStatus: history.changeCropsStatus,
    removeCrops: history.removeCrops,
    selectCropIds: marquee.selectCropIds,
    bedsById
  });

  const { selectedCrops } = selection;
  const holeSelection = useMemo(
    () => resolveHoleSelection(selectedCrops, bedsById),
    [selectedCrops, bedsById]
  );

  const reset = useCallback(() => {
    endTasks();
    palette.resetPalette();
    marquee.clearSelection();
    holeSowing.reset();
    cursor.clear();
  }, [endTasks, palette, marquee, holeSowing, cursor]);

  const seedLotCorrection = useSeedLotCorrection({
    effectiveCropsByBed,
    replacePendingSeedLot: draft.replacePendingSeedLot
  });

  const saveActions = useLayoutSaveActions({
    draft,
    history,
    effectiveCropsByBed,
    onSeedLotRejected: seedLotCorrection.open
  });

  const deleteSelected = useDeleteWithUnplaced(history, selection, marquee);

  const selectPalettePlant = useCallback(
    (plant: PlantListItem | null) => {
      if (plant) palette.selectPalettePlant(plant);
      else palette.cancelPalettePlant();
      holeSowing.choosePlant(plant?.id ?? null);
    },
    [palette, holeSowing]
  );

  return {
    interaction,
    toolMode,
    setToolMode,
    brushPattern: brush.brushPattern,
    setBrushPattern: brush.setBrushPattern,
    brush,
    marquee,
    activePlant: palette.activePlant,
    activePlantId: palette.activePlantId,
    activePlantName: palette.activePlantName,
    ...selection,
    selectedCropIds: marquee.selectedCropIds,
    selectedCropCount: marquee.selectedCropCount,
    preview: palette.preview,
    isSaving: draft.isSaving,
    hasChanges: draft.hasChanges,
    pendingCount: draft.pendingCount,
    effectiveCropsByBed,
    effectiveUnplacedByBed,
    ...saveActions,
    clearHistory: history.clear,
    placeUnplaced: history.placeUnplaced,
    associationCropsByBed,
    canUndo: history.canUndo,
    undo: history.undo,
    canRedo: history.canRedo,
    redo: history.redo,
    selectPalettePlant,
    cancelPalettePlant: palette.cancelPalettePlant,
    dragPalettePlant: palette.dragPalettePlant,
    endPaletteDrag: palette.endPaletteDrag,
    updateDropPreview: palette.updateDropPreview,
    clearPreview: palette.clearPreview,
    dropPlant: palette.dropPlant,
    holeSowing,
    holeSelection,
    tapPlace: (g: Point) => {
      if (sowsOnePlantPerTap(toolMode, brush.brushPattern)) palette.tapPlace(g);
    },
    selectCrop: marquee.selectSingleCrop,
    selectCropIds: marquee.selectCropIds,
    toggleCropSelection: marquee.toggleCropSelection,
    clearSelection: marquee.clearSelection,
    deleteSelectedCrops: deleteSelected,
    duplicateSelectedCrops: marquee.duplicateSelectedCrops,
    removeCrops: history.removeCrops,
    replacePendingSeedLot: draft.replacePendingSeedLot,
    beginCropDrag: cropDrag.beginCropDrag,
    moveCropDrag: cropDrag.moveCropDrag,
    endCropDrag: cropDrag.endCropDrag,
    cancelCropPress: cropDrag.resetCropDrag,
    seedLotCorrection,
    cursor,
    reset
  };
}
