import { useCallback } from 'react';

import { useToast } from '../../../../shared/toast/useToast';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { notifyLayoutSaveResult } from './layoutSaveFeedback';
import {
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveResult
} from './layoutSaveFailure';
import { useLayoutSaveConflict } from './useLayoutSaveConflict';

export interface UseLayoutSaveActionsParams {
  readonly draft: {
    readonly save: (clearHistory: () => void) => Promise<LayoutSaveResult>;
    readonly discardChanges: () => void;
  };
  readonly history: {
    readonly clear: () => void;
    readonly reset: () => void;
  };
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly onSeedLotRejected?: (rejectedLotIds: readonly string[]) => void;
  readonly isLocked: () => boolean;
}

export function useLayoutSaveActions({
  draft,
  history,
  effectiveCropsByBed,
  onSeedLotRejected,
  isLocked
}: UseLayoutSaveActionsParams) {
  const { showErrorToast, showSuccessToast } = useToast();
  const { save: draftSave, discardChanges: draftDiscardChanges } = draft;
  const { clear: clearHistory, reset: resetHistory } = history;
  const { markedCropsByBed, report, clear } =
    useLayoutSaveConflict(effectiveCropsByBed);

  const save = useCallback(async () => {
    if (isLocked()) return;
    clear();
    const result = await draftSave(clearHistory);
    if (result.kind === LAYOUT_SAVE_RESULTS.spatialConflict)
      report(result.mark);
    if (result.kind === LAYOUT_SAVE_RESULTS.seedLotRejected) {
      onSeedLotRejected?.(result.rejectedLotIds);
    }
    notifyLayoutSaveResult(result, {
      showErrorToast,
      showSuccessToast,
      clearHistory
    });
  }, [
    isLocked,
    draftSave,
    clear,
    report,
    onSeedLotRejected,
    clearHistory,
    showErrorToast,
    showSuccessToast
  ]);

  const discardChanges = useCallback(() => {
    if (isLocked()) return;
    clear();
    draftDiscardChanges();
    resetHistory();
  }, [isLocked, clear, draftDiscardChanges, resetHistory]);

  return { save, discardChanges, markedCropsByBed, reportSaveConflict: report };
}
