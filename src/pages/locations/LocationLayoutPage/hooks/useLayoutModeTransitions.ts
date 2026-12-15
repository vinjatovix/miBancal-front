import { useCallback, useState } from 'react';

import type { LayoutMode } from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLayoutModeController } from './useLayoutModeController';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';

export interface UseLayoutModeTransitionsParams {
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly modeController: ReturnType<typeof useLayoutModeController>;
  readonly selectedBedId: string | null;
}

export function useLayoutModeTransitions({
  editor,
  placement,
  modeController,
  selectedBedId
}: UseLayoutModeTransitionsParams) {
  const [pendingLeaveMode, setPendingLeaveMode] = useState<LayoutMode | null>(
    null
  );
  const [isDiscardPlantingOpen, setIsDiscardPlantingOpen] = useState(false);

  const performModeChange = useCallback(
    (nextMode: LayoutMode) => {
      if (nextMode === 'plants') {
        placement.reset();
        modeController.enterPlanting(selectedBedId);
        return;
      }
      if (editor.mode === 'plants') {
        placement.clearSelection();
        placement.reset();
      }
      modeController.setMode(nextMode);
    },
    [editor.mode, modeController, placement, selectedBedId]
  );

  const handleModeChange = useCallback(
    (nextMode: LayoutMode) => {
      if (nextMode === editor.mode) return;
      const isLeavingPlanting =
        editor.mode === 'plants' && nextMode !== 'plants';
      if (isLeavingPlanting && placement.hasChanges) {
        setPendingLeaveMode(nextMode);
        return;
      }
      const isLeavingPosition =
        editor.mode === 'position' && nextMode !== 'position';
      if (isLeavingPosition && editor.dirty) {
        setPendingLeaveMode(nextMode);
        editor.promptDiscard();
        return;
      }
      performModeChange(nextMode);
    },
    [editor, placement.hasChanges, performModeChange]
  );

  const confirmLeavePlanting = useCallback(() => {
    const nextMode = pendingLeaveMode;
    setPendingLeaveMode(null);
    if (!nextMode) return;
    placement.discardChanges();
    performModeChange(nextMode);
  }, [pendingLeaveMode, placement, performModeChange]);

  const cancelLeavePlanting = useCallback(() => setPendingLeaveMode(null), []);

  const confirmDiscardPosition = useCallback(() => {
    const nextMode = pendingLeaveMode ?? 'read';
    setPendingLeaveMode(null);
    editor.discard();
    editor.cancelDiscard();
    performModeChange(nextMode);
  }, [pendingLeaveMode, editor, performModeChange]);

  const cancelDiscardPosition = useCallback(() => {
    setPendingLeaveMode(null);
    editor.cancelDiscard();
  }, [editor]);

  const discardPendingChanges = useCallback(() => {
    editor.discard();
    editor.cancelDiscard();
    placement.discardChanges();
    setPendingLeaveMode(null);
  }, [editor, placement]);

  const openDiscardPlanting = useCallback(
    () => setIsDiscardPlantingOpen(true),
    []
  );

  const confirmDiscardPlanting = useCallback(() => {
    setIsDiscardPlantingOpen(false);
    placement.discardChanges();
  }, [placement]);

  const cancelDiscardPlanting = useCallback(
    () => setIsDiscardPlantingOpen(false),
    []
  );

  return {
    handleModeChange,
    isLeavePlantingOpen: pendingLeaveMode !== null && editor.mode === 'plants',
    confirmLeavePlanting,
    cancelLeavePlanting,
    confirmDiscardPosition,
    cancelDiscardPosition,
    discardPendingChanges,
    isDiscardPlantingOpen,
    openDiscardPlanting,
    confirmDiscardPlanting,
    cancelDiscardPlanting
  };
}
