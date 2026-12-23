import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayoutEditor } from './useLayoutEditor';
import { useLayoutKeyboardShortcuts } from './useLayoutKeyboardShortcuts';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';

type LayoutPlacement = ReturnType<typeof useLayoutPlantPlacement>;

export interface UseLocationLayoutShortcutsParams {
  readonly editor: LayoutEditor;
  readonly placement: LayoutPlacement;
  readonly selectedBedId: string | null;
  readonly onModeChange: (mode: LayoutMode) => void;
  readonly onRequestDeleteBed: () => void;
  readonly onFitToView: () => void;
  readonly isPlacingUnplaced?: boolean;
  readonly onCancelUnplacedPlacement?: () => void;
  readonly isTransplantPlacing?: boolean;
  readonly onTransplantEscape?: () => void;
  readonly cancelGesture?: () => void;
}

function deleteSelection({
  editor,
  placement,
  selectedBedId,
  isPlacingUnplaced,
  onRequestDeleteBed
}: UseLocationLayoutShortcutsParams): void {
  if (isPlacingUnplaced) return;
  if (editor.mode === LAYOUT_MODES.plants && placement.selectedCropCount > 0) {
    placement.deleteSelectedCrops();
  } else if (editor.mode === LAYOUT_MODES.position && selectedBedId) {
    onRequestDeleteBed();
  }
}

function duplicateSelection({
  editor,
  placement,
  isPlacingUnplaced
}: UseLocationLayoutShortcutsParams): void {
  if (isPlacingUnplaced || placement.duplicateBlockedReason) return;
  if (editor.mode === LAYOUT_MODES.plants && placement.selectedCropCount > 0) {
    placement.duplicateSelectedCrops();
  }
}

function clearSelection({
  editor,
  placement,
  isPlacingUnplaced,
  onCancelUnplacedPlacement,
  cancelGesture
}: UseLocationLayoutShortcutsParams): void {
  if (isPlacingUnplaced) onCancelUnplacedPlacement?.();
  else if (editor.mode === LAYOUT_MODES.plants) placement.clearSelection();
  else if (editor.mode === LAYOUT_MODES.position) {
    cancelGesture?.();
    editor.deselectBed();
  }
}

export function useLocationLayoutShortcuts(
  params: UseLocationLayoutShortcutsParams
): void {
  const { editor, placement, selectedBedId, onModeChange, onFitToView } =
    params;
  const isPosition = editor.mode === LAYOUT_MODES.position;

  useLayoutKeyboardShortcuts({
    mode: editor.mode,
    setMode: onModeChange,
    setTool: params.isPlacingUnplaced ? undefined : placement.setToolMode,
    onRotateSelected: () => {
      if (!isPosition) return;
      if (editor.selectedGreenhouseId) editor.greenhouse.rotate(90);
      else if (selectedBedId) editor.rotateBedBy(selectedBedId, 90);
    },
    onUnplaceSelected: () => {
      if (!isPosition) return;
      if (editor.selectedGreenhouseId) editor.greenhouse.unplace();
      else if (selectedBedId) editor.unplaceSelected();
    },
    onDeleteSelected: () => deleteSelection(params),
    onDuplicateSelected: () => duplicateSelection(params),
    onClearSelection: () => clearSelection(params),
    onFitToView,
    onSave: editor.save,
    canSave: editor.dirty && !editor.saving,
    isTransplantPlacing: params.isTransplantPlacing,
    onTransplantEscape: params.onTransplantEscape
  });
}
