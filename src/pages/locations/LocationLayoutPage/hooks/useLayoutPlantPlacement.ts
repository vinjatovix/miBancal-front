import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { useAuth } from '../../../../shared/auth/useAuth';
import { useToast } from '../../../../shared/toast/useToast';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { PlantingToolMode } from '../../../../types/PlantInstance/brushSelectionTypes';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import { invalidateSavedBeds } from './layoutBedInvalidation';
import { evaluateStoredPlacement } from './layoutPlantingOperations';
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

export interface UseLayoutPlantPlacementParams {
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed?: ReadonlyMap<string, readonly UnplacedCrop[]>;
  readonly activeBedId?: string | null;
}

export function useLayoutPlantPlacement({
  beds,
  cropsByBed,
  unplacedByBed,
  activeBedId = null
}: UseLayoutPlantPlacementParams) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();
  const { showSuccessToast, showErrorToast, showToast } = useToast();

  const [toolMode, setToolMode] = useState<PlantingToolMode>('brush');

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

  const evaluateStored = useCallback(
    (
      bed: ResolvedBed,
      stored: Coordinates,
      vitalRadius: number,
      ignoreCropId?: string
    ) =>
      evaluateStoredPlacement(
        bed,
        stored,
        vitalRadius,
        effectiveCropsByBed.get(bed.id) ?? [],
        ignoreCropId
      ),
    [effectiveCropsByBed]
  );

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
    isEnabled: toolMode === 'select',
    beds,
    bedsById,
    cropsByBed: effectiveCropsByBed,
    activeBedId,
    addCrops: history.addCrops,
    moveCrops: history.moveCrops,
    moveHole: history.moveHole,
    removeCrops: history.removeCrops,
    onAnnounceError: announceError
  });

  const holeSowing = useHoleSowing({
    addCrops: history.addCrops,
    onAnnounceError: announceError,
    cropsByBed: effectiveCropsByBed
  });

  const palette = useLayoutPalettePlacement({
    beds,
    evaluateStored,
    addCrop: history.addCrop,
    placeHole: holeSowing.placeHole,
    onAnnounceError: announceError,
    onClearSelection: marquee.clearSelection
  });

  const brush = useLayoutBrushPlacement({
    isEnabled: toolMode === 'brush',
    beds,
    cropsByBed: effectiveCropsByBed,
    activePlant: palette.activePlant,
    activeBedId,
    initialPattern: 'individual',
    onAnnounceSuccess: (msg) => showSuccessToast(msg),
    onAnnounceWarning: (msg) => showToast({ message: msg, variant: 'warning' }),
    onAnnounceError: announceError,
    addCrops: history.addCrops,
    placeHole: holeSowing.placeHole
  });

  const cropDrag = useLayoutSingleCropDrag({
    bedsById,
    cropsByBed: effectiveCropsByBed,
    evaluateStored,
    moveCrop: history.moveCrop,
    moveHole: history.moveHole,
    setPreview: palette.setPreview,
    onSelectSingleCrop: marquee.selectSingleCrop,
    onAnnounceError: announceError
  });

  const cursor = useLayoutCursorPreview(
    { toolMode, beds, activeBedId, cropsByBed: effectiveCropsByBed },
    { brush, palette, holeSowing, marquee }
  );

  const { preview: palettePreview } = palette;
  const { draggingCropId } = cropDrag;
  const { groupMovePreview } = marquee;

  const { activePlant } = palette;
  const {
    isDrawing: isBrushDrawing,
    strokeBedId: brushStrokeBedId,
    candidates: brushCandidates
  } = brush;
  const { associationCropsByBed } = useAssociationPreviewCrops({
    effectiveCropsByBed,
    draggingCropId,
    palettePreview,
    groupMovePreview,
    activePlant,
    isBrushDrawing,
    brushStrokeBedId,
    brushCandidates,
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
    palette.resetPalette();
    cropDrag.resetCropDrag();
    marquee.clearSelection();
    brush.cancelStroke();
    holeSowing.reset();
    cursor.clear();
  }, [palette, cropDrag, marquee, brush, holeSowing, cursor]);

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
    updateDropPreview: palette.updateDropPreview,
    clearPreview: palette.clearPreview,
    dropPlant: palette.dropPlant,
    holeSowing,
    holeSelection,
    tapPlace: (g: Point) => {
      if (
        toolMode === 'plant-single' ||
        (toolMode === 'brush' && brush.brushPattern === 'individual')
      ) {
        palette.tapPlace(g);
      }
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
    seedLotCorrection,
    cursor,
    reset
  };
}
