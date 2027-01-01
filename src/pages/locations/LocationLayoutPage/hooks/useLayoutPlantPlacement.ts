import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { useAuth } from '../../../../shared/auth/useAuth';
import { useToast } from '../../../../shared/toast/useToast';
import { PLANTING_TOOLS } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { PlantInstanceResponse } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { cacheUpdatedCrops } from './cropDetails/cacheUpdatedCrops';
import { useCropDetailsOfSelection } from './cropDetails/useCropDetailsOfSelection';
import { useLostCorrections } from './cropDetails/useLostCorrections';
import { useSelectedBedsLoad } from './cropDetails/useSelectedBedsLoad';
import { useSelectedCropDetails } from './cropDetails/useSelectedCropDetails';
import { settledSelectionOf } from './interaction/interactionView';
import { RESTING_BRUSH_STATE } from './interaction/layoutInteractionReducer';
import { isPlanLocked } from './interaction/planSaving';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import { usePlanLock } from './interaction/usePlanLock';
import { useSowingTaskControls } from './interaction/useSowingTaskControls';
import { useSowingTool } from './interaction/useSowingTool';
import { invalidateSavedLayout } from './layoutBedInvalidation';
import { indexServerCrops } from './layoutPlantingDraftOverlay';
import { useAssociationPreviewCrops } from './useAssociationPreviewCrops';
import { useCropCorrectionState } from './useCropCorrectionState';
import { useLayoutCursorPreview } from './useLayoutCursorPreview';
import { useLayoutMarqueeSelection } from './useLayoutMarqueeSelection';
import { useLayoutPlanCache } from './useLayoutPlanCache';
import { useLayoutPlantingDraft } from './useLayoutPlantingDraft';
import { useLayoutPlantingHistory } from './useLayoutPlantingHistory';
import { useLayoutSelectedCropsState } from './useLayoutSelectedCropsState';
import { usePlantSowing } from './usePlantSowing';
import { useSeedLotCorrection } from './useSeedLotCorrection';
import { useLayoutSaveActions } from './useLayoutSaveActions';
import { useSeedAndMarkCommands } from './useSeedAndMarkCommands';
import { useSowingDay } from './useSowingDay';
import type { SelectionHold } from './useSelectionRequest';
import { useStoredPlacementEvaluation } from './useStoredPlacementEvaluation';

export interface UseLayoutPlantPlacementParams {
  readonly locationId: string;
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed?: ReadonlyMap<string, readonly UnplacedCrop[]>;
  readonly activeBedId?: string | null;
  readonly isLoadingCrops?: boolean;
  readonly interaction?: LayoutInteraction;
  readonly selectionHold?: SelectionHold;
}

export function useLayoutPlantPlacement({
  locationId,
  beds,
  cropsByBed,
  unplacedByBed,
  activeBedId = null,
  isLoadingCrops = false,
  interaction: sharedInteraction,
  selectionHold
}: UseLayoutPlantPlacementParams) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();
  const { showErrorToast } = useToast();

  const interaction = useSharedInteraction(
    sharedInteraction,
    RESTING_BRUSH_STATE
  );
  const isLocked = usePlanLock(interaction);
  const { toolMode, setToolMode: chooseTool } = useSowingTool(interaction);

  const bedsById = useMemo(() => new Map(beds.map((b) => [b.id, b])), [beds]);

  const invalidateBeds = useCallback(
    (bedIds: readonly string[]) =>
      invalidateSavedLayout(queryClient, userId, bedIds),
    [queryClient, userId]
  );

  const storeUpdatedCrops = useCallback(
    (crops: readonly PlantInstanceResponse[]) =>
      cacheUpdatedCrops(queryClient, userId, crops),
    [queryClient, userId]
  );

  const planCache = useLayoutPlanCache(locationId);
  const correctionState = useCropCorrectionState();
  const settledSelection = settledSelectionOf(interaction.state);
  const serverById = useMemo(
    () => indexServerCrops(cropsByBed, unplacedByBed ?? new Map()),
    [cropsByBed, unplacedByBed]
  );
  const loadedDetails = useSelectedCropDetails({
    userId,
    serverById,
    selectedCropIds: settledSelection,
    corrections: correctionState.corrections
  });

  const sowingDay = useSowingDay();
  const draft = useLayoutPlantingDraft({
    cropsByBed,
    unplacedByBed,
    storeUpdatedCrops,
    invalidateBeds,
    planCache,
    areCropsLoaded: !isLoadingCrops,
    bedsById,
    correctionState,
    cropDetailsById: loadedDetails.detailsById,
    today: sowingDay.today,
    interaction
  });
  useLostCorrections({
    isSettled: !isPlanLocked(interaction.state) && !isLoadingCrops,
    correctionState,
    removals: draft.removals,
    detailsById: loadedDetails.detailsById,
    serverById,
    today: sowingDay.today
  });
  const { effectiveCropsByBed, effectiveUnplacedByBed } = draft;

  useSelectedBedsLoad(userId, effectiveCropsByBed, settledSelection);

  const { created, effectiveCorrections } = draft;
  const cropDetails = useCropDetailsOfSelection({
    cropsByBed: effectiveCropsByBed,
    selection: settledSelection,
    created,
    corrections: effectiveCorrections,
    loaded: loadedDetails
  });

  const evaluateStored = useStoredPlacementEvaluation(effectiveCropsByBed);

  const history = useLayoutPlantingHistory(
    draft,
    effectiveCropsByBed,
    effectiveUnplacedByBed,
    isLocked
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
    unplacedByBed: effectiveUnplacedByBed,
    activeBedId,
    addCrops: history.addCrops,
    moveCrops: history.moveCrops,
    moveHole: history.moveHole,
    removeCrops: history.removeCrops,
    onAnnounceError: announceError,
    interaction,
    hold: selectionHold,
    cropDetails
  });

  const { palette, brush, holeSowing, origin, fold, selectPalettePlant } =
    usePlantSowing({
      interaction,
      toolMode,
      beds,
      activeBedId,
      cropsByBed: effectiveCropsByBed,
      evaluateStored,
      history,
      sowingDay,
      onAnnounceError: announceError,
      onClearSelection: marquee.clearSelection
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

  const cursor = useLayoutCursorPreview(
    { toolMode, beds, activeBedId, cropsByBed: effectiveCropsByBed },
    { brush, palette, holeSowing, marquee }
  );

  const { setToolMode, endTasks } = useSowingTaskControls({
    interaction,
    chooseTool
  });

  const { associationCropsByBed } = useAssociationPreviewCrops({
    effectiveCropsByBed,
    groupMovePreview: marquee.groupMovePreview,
    activePlant: palette.activePlant,
    isBrushDrawing: brush.isDrawing,
    brushStrokeBedId: brush.strokeBedId,
    brushCandidates: brush.candidates,
    cursorPreview: cursor.preview
  });

  const reset = useCallback(() => {
    endTasks();
    palette.resetPalette();
    marquee.clearSelection();
    holeSowing.reset();
    sowingDay.reset();
    origin.reset();
    fold.reset();
    cursor.clear();
  }, [endTasks, palette, marquee, holeSowing, sowingDay, origin, fold, cursor]);

  const seedAndMarkCommands = useSeedAndMarkCommands({
    interaction,
    effectiveUnplacedByBed,
    removeCrops: history.removeCrops,
    selectCropIds: marquee.selectCropIds
  });

  const { replacePendingSeedLot: replaceLotOfDraft } = draft;
  const replacePendingSeedLot = useCallback(
    (oldId: string, newId: string | null) => {
      if (!isLocked()) replaceLotOfDraft(oldId, newId);
    },
    [isLocked, replaceLotOfDraft]
  );

  const seedLotCorrection = useSeedLotCorrection({
    effectiveCropsByBed,
    corrections: effectiveCorrections,
    serverById,
    replacePendingSeedLot
  });

  const saveActions = useLayoutSaveActions({
    draft,
    history,
    effectiveCropsByBed,
    onSeedLotRejected: seedLotCorrection.open,
    isLocked
  });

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
    sowingDay,
    origin,
    fold,
    selectCrop: marquee.selectSingleCrop,
    selectCropIds: marquee.selectCropIds,
    clearSelection: marquee.clearSelection,
    deleteSelectedCrops: marquee.deleteSelectedCrops,
    duplicateSelectedCrops: marquee.duplicateSelectedCrops,
    removeCrops: history.removeCrops,
    ...seedAndMarkCommands,
    cropDetails,
    corrections: effectiveCorrections,
    correctCrops: history.correctCrops,
    replacePendingSeedLot,
    seedLotCorrection,
    cursor,
    reset
  };
}
