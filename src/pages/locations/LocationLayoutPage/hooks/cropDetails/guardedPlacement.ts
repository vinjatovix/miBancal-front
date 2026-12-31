import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import { PLAN_ACTIONS, type RequestPlanAction } from './planActions';
import type { CropDetailsForm } from './useCropDetailsForm';

type Placement = ReturnType<typeof useLayoutPlantPlacement>;

type CardForm = Pick<CropDetailsForm, 'hasUnapplied' | 'correctedCropIds'>;

function uncountedCorrections(
  { cropDetails, corrections }: Placement,
  { correctedCropIds }: CardForm
): number {
  return cropDetails.crops.filter(
    ({ crop, saved }) =>
      saved && correctedCropIds.has(crop.id) && !corrections.has(crop.id)
  ).length;
}

export function guardedPlacement(
  placement: Placement,
  form: CardForm,
  request: RequestPlanAction
): Placement {
  return {
    ...placement,
    hasChanges: placement.hasChanges || form.hasUnapplied,
    pendingCount:
      placement.pendingCount + uncountedCorrections(placement, form),
    canUndo: placement.canUndo || form.hasUnapplied,
    undo: () => request({ kind: PLAN_ACTIONS.undo }),
    canRedo: placement.canRedo && !form.hasUnapplied,
    dropPlant: (point, plantId) =>
      request({
        kind: PLAN_ACTIONS.dropPlant,
        drop: (onPlaced) => placement.dropPlant(point, plantId, onPlaced)
      }),
    changeSelectedCropsStatus: (status) =>
      request({ kind: PLAN_ACTIONS.changeStatus, status }),
    selectCropIds: (ids) =>
      request({ kind: PLAN_ACTIONS.changeSelection, ids }),
    clearSelection: () =>
      request({ kind: PLAN_ACTIONS.changeSelection, ids: new Set() }),
    markUnplaced: (bedId, cropIds) =>
      request({ kind: PLAN_ACTIONS.markUnplaced, bedId, cropIds }),
    removeSeed: (seedId, keepIds) =>
      request({ kind: PLAN_ACTIONS.delete, seedId, keepIds }),
    setToolMode: (tool, pattern) => {
      if (tool === placement.toolMode) placement.setToolMode(tool, pattern);
      else request({ kind: PLAN_ACTIONS.changeTool, tool, pattern });
    },
    selectPalettePlant: (plant) => {
      if (plant) request({ kind: PLAN_ACTIONS.choosePlant, plant });
      else placement.selectPalettePlant(null);
    },
    duplicateSelectedCrops: () => request({ kind: PLAN_ACTIONS.duplicate }),
    deleteSelectedCrops: () => request({ kind: PLAN_ACTIONS.delete }),
    retirement: {
      ...placement.retirement,
      open: () => request({ kind: PLAN_ACTIONS.retire }),
      openThinning: ({ id }, keepIds) =>
        request({ kind: PLAN_ACTIONS.thinHole, seedId: id, keepIds })
    }
  };
}
