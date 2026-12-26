import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import { PLAN_ACTIONS, type RequestPlanAction } from './planActions';

type Placement = ReturnType<typeof useLayoutPlantPlacement>;

export function guardedPlacement(
  placement: Placement,
  request: RequestPlanAction
): Placement {
  return {
    ...placement,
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
