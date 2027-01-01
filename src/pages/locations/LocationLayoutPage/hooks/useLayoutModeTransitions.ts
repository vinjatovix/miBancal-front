import { useCallback, useState } from 'react';

import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { usePlanLock } from './interaction/usePlanLock';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLayoutModeController } from './useLayoutModeController';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';

export interface UseLayoutModeTransitionsParams {
  readonly interaction: Pick<LayoutInteraction, 'getState'>;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly modeController: ReturnType<typeof useLayoutModeController>;
  readonly selectedBedId: string | null;
  readonly cancelGesture?: () => void;
  readonly discardUnappliedDetails?: () => void;
}

export function useLayoutModeTransitions({
  interaction,
  editor,
  placement,
  modeController,
  selectedBedId,
  cancelGesture,
  discardUnappliedDetails
}: UseLayoutModeTransitionsParams) {
  const isLocked = usePlanLock(interaction);
  const [pendingLeaveMode, setPendingLeaveMode] = useState<LayoutMode | null>(
    null
  );
  const [isDiscardPlantingOpen, setIsDiscardPlantingOpen] = useState(false);

  const discardPlantingChanges = useCallback(() => {
    placement.discardChanges();
    discardUnappliedDetails?.();
  }, [placement, discardUnappliedDetails]);

  const performModeChange = useCallback(
    (nextMode: LayoutMode) => {
      if (nextMode === LAYOUT_MODES.plants) {
        placement.reset();
        modeController.enterPlanting(selectedBedId);
        return;
      }
      if (editor.mode === LAYOUT_MODES.plants) {
        placement.clearSelection();
        placement.reset();
      }
      modeController.setMode(nextMode);
    },
    [editor.mode, modeController, placement, selectedBedId]
  );

  const handleModeChange = useCallback(
    (nextMode: LayoutMode) => {
      if (isLocked() || nextMode === editor.mode) return;
      cancelGesture?.();
      const isLeavingPlanting =
        editor.mode === LAYOUT_MODES.plants && nextMode !== LAYOUT_MODES.plants;
      if (isLeavingPlanting && placement.hasChanges) {
        setPendingLeaveMode(nextMode);
        return;
      }
      const isLeavingPosition =
        editor.mode === LAYOUT_MODES.position &&
        nextMode !== LAYOUT_MODES.position;
      if (isLeavingPosition && editor.dirty) {
        setPendingLeaveMode(nextMode);
        editor.promptDiscard();
        return;
      }
      performModeChange(nextMode);
    },
    [isLocked, editor, placement.hasChanges, performModeChange, cancelGesture]
  );

  const confirmLeavePlanting = useCallback(() => {
    const nextMode = pendingLeaveMode;
    setPendingLeaveMode(null);
    if (!nextMode) return;
    discardPlantingChanges();
    performModeChange(nextMode);
  }, [pendingLeaveMode, discardPlantingChanges, performModeChange]);

  const cancelLeavePlanting = useCallback(() => setPendingLeaveMode(null), []);

  const confirmDiscardPosition = useCallback(() => {
    const nextMode = pendingLeaveMode ?? LAYOUT_MODES.read;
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
    discardPlantingChanges();
    setPendingLeaveMode(null);
  }, [editor, discardPlantingChanges]);

  const openDiscardPlanting = useCallback(() => {
    if (!isLocked()) setIsDiscardPlantingOpen(true);
  }, [isLocked]);

  const confirmDiscardPlanting = useCallback(() => {
    setIsDiscardPlantingOpen(false);
    discardPlantingChanges();
  }, [discardPlantingChanges]);

  const cancelDiscardPlanting = useCallback(
    () => setIsDiscardPlantingOpen(false),
    []
  );

  return {
    handleModeChange,
    isLeavePlantingOpen:
      pendingLeaveMode !== null && editor.mode === LAYOUT_MODES.plants,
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
