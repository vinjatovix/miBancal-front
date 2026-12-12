import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { useAuth } from '../../../../shared/auth/useAuth';
import { useToast } from '../../../../shared/toast/useToast';
import type {
  Coordinates,
  CropGrowthStatus
} from '../../../../types/PlantInstance/PlantInstance';
import type { PlantingToolMode } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { buildAssociationCropsByBed } from './associationPreviewCrops';
import { invalidateSavedBeds } from './layoutBedInvalidation';
import { buildBrushPreviewCrops } from './layoutBrushPreview';
import { evaluateStoredPlacement } from './layoutPlantingOperations';
import { useLayoutBrushPlacement } from './useLayoutBrushPlacement';
import { useLayoutMarqueeSelection } from './useLayoutMarqueeSelection';
import { useLayoutPalettePlacement } from './useLayoutPalettePlacement';
import { useLayoutPlantingDraft } from './useLayoutPlantingDraft';
import { useLayoutPlantingHistory } from './useLayoutPlantingHistory';
import { useLayoutCropRetirement } from './useLayoutCropRetirement';
import { useLayoutSaveActions } from './useLayoutSaveActions';
import { useLayoutSingleCropDrag } from './useLayoutSingleCropDrag';

export interface UseLayoutPlantPlacementParams {
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly activeBedId?: string | null;
}

export function useLayoutPlantPlacement({
  beds,
  cropsByBed,
  activeBedId = null
}: UseLayoutPlantPlacementParams) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();
  const { showSuccessToast, showErrorToast, showToast } = useToast();

  const [toolMode, setToolMode] = useState<PlantingToolMode>('brush');

  const bedsById = useMemo(() => {
    const map = new Map<string, ResolvedBed>();
    for (const bed of beds) map.set(bed.id, bed);
    return map;
  }, [beds]);

  const invalidateBeds = useCallback(
    (bedIds: readonly string[]) =>
      invalidateSavedBeds(queryClient, userId, bedIds),
    [queryClient, userId]
  );

  const draft = useLayoutPlantingDraft({
    cropsByBed,
    invalidateBeds,
    bedsById
  });
  const effectiveCropsByBed = draft.effectiveCropsByBed;

  const evaluateStored = useCallback(
    (
      bed: ResolvedBed,
      stored: Coordinates,
      vitalRadius: number,
      ignoreCropId?: string
    ) => {
      const others = effectiveCropsByBed.get(bed.id) ?? [];
      return evaluateStoredPlacement(
        bed,
        stored,
        vitalRadius,
        others,
        ignoreCropId
      );
    },
    [effectiveCropsByBed]
  );

  const history = useLayoutPlantingHistory(draft, effectiveCropsByBed);

  const marquee = useLayoutMarqueeSelection({
    isEnabled: toolMode === 'select',
    beds,
    cropsByBed: effectiveCropsByBed,
    activeBedId,
    addCrops: history.addCrops,
    moveCrops: history.moveCrops,
    removeCrops: history.removeCrops,
    onAnnounceError: (msg) => showErrorToast(null, msg)
  });

  const palette = useLayoutPalettePlacement({
    beds,
    evaluateStored,
    addCrop: history.addCrop,
    onAnnounceError: (msg) => showErrorToast(null, msg),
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
    onAnnounceError: (msg) => showErrorToast(null, msg),
    addCrops: history.addCrops
  });

  const cropDrag = useLayoutSingleCropDrag({
    bedsById,
    cropsByBed: effectiveCropsByBed,
    evaluateStored,
    moveCrop: history.moveCrop,
    setPreview: palette.setPreview,
    onSelectSingleCrop: marquee.selectSingleCrop,
    onAnnounceError: (msg) => showErrorToast(null, msg)
  });

  const { preview: palettePreview } = palette;
  const { draggingCropId } = cropDrag;
  const { groupMovePreview } = marquee;

  const { activePlant } = palette;
  const {
    isDrawing: isBrushDrawing,
    strokeBedId: brushStrokeBedId,
    candidates: brushCandidates
  } = brush;
  const brushPreviewCrops = useMemo(
    () =>
      buildBrushPreviewCrops({
        isDrawing: isBrushDrawing,
        strokeBedId: brushStrokeBedId,
        candidates: brushCandidates,
        activePlant
      }),
    [isBrushDrawing, brushStrokeBedId, brushCandidates, activePlant]
  );

  const associationCropsByBed = useMemo(
    () =>
      buildAssociationCropsByBed({
        effectiveCropsByBed,
        draggingCropId,
        singlePreview: palettePreview,
        groupMovePreview,
        brushPreviewCrops
      }),
    [
      effectiveCropsByBed,
      draggingCropId,
      palettePreview,
      groupMovePreview,
      brushPreviewCrops
    ]
  );

  const { selectedCropIds } = marquee;
  const selectedCrops = useMemo(() => {
    if (selectedCropIds.size === 0) return [];
    return [...effectiveCropsByBed.values()]
      .flat()
      .filter((crop) => selectedCropIds.has(crop.id));
  }, [selectedCropIds, effectiveCropsByBed]);
  const selectedCrop =
    selectedCropIds.size === 1 && selectedCrops.length === 1
      ? selectedCrops[0]
      : null;
  const selectedCropId = selectedCrop?.id ?? null;

  const { changeCropsStatus } = history;
  const changeSelectedCropsStatus = useCallback(
    (status: CropGrowthStatus) => {
      changeCropsStatus(
        selectedCrops.map((crop) => crop.id),
        status
      );
    },
    [selectedCrops, changeCropsStatus]
  );

  const retirement = useLayoutCropRetirement({
    selectedCrops,
    removeCrops: history.removeCrops,
    selectCropIds: marquee.selectCropIds
  });

  const reset = useCallback(() => {
    palette.resetPalette();
    cropDrag.resetCropDrag();
    marquee.clearSelection();
    brush.cancelStroke();
  }, [palette, cropDrag, marquee, brush]);

  const { save, discardChanges, markedCropsByBed } = useLayoutSaveActions({
    draft,
    history,
    effectiveCropsByBed
  });

  return {
    toolMode,
    setToolMode,
    brushPattern: brush.brushPattern,
    brushAllowsPatterns: brush.allowsBrushPatterns,
    setBrushPattern: brush.setBrushPattern,
    brush,
    marquee,
    activePlant: palette.activePlant,
    activePlantId: palette.activePlantId,
    activePlantName: palette.activePlantName,
    selectedCropId,
    selectedCropIds: marquee.selectedCropIds,
    selectedCropCount: marquee.selectedCropCount,
    selectedCrop,
    selectedCrops,
    changeSelectedCropsStatus,
    retirement,
    preview: palette.preview,
    isSaving: draft.isSaving,
    hasChanges: draft.hasChanges,
    pendingCount: draft.pendingCount,
    effectiveCropsByBed,
    markedCropsByBed,
    associationCropsByBed,
    save,
    discardChanges,
    canUndo: history.canUndo,
    undo: history.undo,
    canRedo: history.canRedo,
    redo: history.redo,
    selectPalettePlant: palette.selectPalettePlant,
    cancelPalettePlant: palette.cancelPalettePlant,
    dragPalettePlant: palette.dragPalettePlant,
    updateDropPreview: palette.updateDropPreview,
    clearPreview: palette.clearPreview,
    dropPlant: palette.dropPlant,
    tapPlace: (g: Point) => {
      if (
        toolMode === 'plant-single' ||
        (toolMode === 'brush' && brush.brushPattern === 'individual')
      ) {
        palette.tapPlace(g);
      }
    },
    selectCrop: marquee.selectSingleCrop,
    toggleCropSelection: marquee.toggleCropSelection,
    clearSelection: marquee.clearSelection,
    deleteSelectedCrops: marquee.deleteSelectedCrops,
    duplicateSelectedCrops: marquee.duplicateSelectedCrops,
    beginCropDrag: cropDrag.beginCropDrag,
    moveCropDrag: cropDrag.moveCropDrag,
    endCropDrag: cropDrag.endCropDrag,
    reset
  };
}
