import type { LayoutMode } from '../../../../components/beds/layout/utils/layoutTypes';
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
}

function deleteSelection({
  editor,
  placement,
  selectedBedId,
  onRequestDeleteBed
}: UseLocationLayoutShortcutsParams): void {
  if (editor.mode === 'plants' && placement.selectedCropCount > 0) {
    placement.deleteSelectedCrops();
  } else if (editor.mode === 'position' && selectedBedId) {
    onRequestDeleteBed();
  }
}

function clearSelection({
  editor,
  placement
}: UseLocationLayoutShortcutsParams): void {
  if (editor.mode === 'plants') placement.clearSelection();
  else if (editor.mode === 'position') editor.deselectBed();
}

export function useLocationLayoutShortcuts(
  params: UseLocationLayoutShortcutsParams
): void {
  const { editor, placement, selectedBedId, onModeChange, onFitToView } =
    params;
  const isPosition = editor.mode === 'position';
  const isPlanting = editor.mode === 'plants';

  useLayoutKeyboardShortcuts({
    mode: editor.mode,
    setMode: onModeChange,
    setTool: placement.setToolMode,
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
    onDuplicateSelected: () => {
      if (isPlanting && placement.selectedCropCount > 0) {
        placement.duplicateSelectedCrops();
      }
    },
    onClearSelection: () => clearSelection(params),
    onFitToView,
    onSave: editor.save,
    canSave: editor.dirty && !editor.saving
  });
}
