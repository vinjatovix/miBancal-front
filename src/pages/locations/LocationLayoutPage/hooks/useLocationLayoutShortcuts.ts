import {
  LAYOUT_MODES,
  type LayoutMode,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../types/PlantInstance/brushSelectionTypes';
import { isPlanLocked } from './interaction/planSaving';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { scopesFor } from './shortcutScopes';
import { sowingSurfacesFor } from './sowingSurfaces';
import type { LayoutCommands } from './useLayoutCommands';
import type { LayoutEditor } from './useLayoutEditor';
import {
  useLayoutKeyboardShortcuts,
  type UseLayoutKeyboardShortcutsConfig
} from './useLayoutKeyboardShortcuts';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';

type LayoutPlacement = ReturnType<typeof useLayoutPlantPlacement>;

interface CommandShortcutsParams {
  readonly interaction: LayoutInteraction;
  readonly commands: LayoutCommands;
  readonly editor: LayoutEditor;
  readonly placement: LayoutPlacement;
  readonly selectedBed: ResolvedBed | undefined;
  readonly isPlanVisible: boolean;
}

export interface UseLocationLayoutShortcutsParams {
  readonly interaction?: undefined;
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
  onRequestDeleteBed
}: UseLocationLayoutShortcutsParams): void {
  if (editor.mode === LAYOUT_MODES.plants && placement.selectedCropCount > 0) {
    placement.deleteSelectedCrops();
  } else if (editor.mode === LAYOUT_MODES.position && selectedBedId) {
    onRequestDeleteBed();
  }
}

function duplicateSelection({
  editor,
  placement
}: UseLocationLayoutShortcutsParams): void {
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

function handlersConfig(
  params: UseLocationLayoutShortcutsParams
): UseLayoutKeyboardShortcutsConfig {
  const { editor, placement, selectedBedId } = params;
  return {
    mode: editor.mode,
    setMode: params.onModeChange,
    setTool: placement.setToolMode,
    onSelectIndividualBrush: () => {
      placement.setToolMode(PLANTING_TOOLS.brush);
      placement.setBrushPattern(BRUSH_PATTERNS.individual);
    },
    onRotateSelected: () => {
      if (editor.selectedGreenhouseId) editor.greenhouse.rotate(90);
      else if (selectedBedId) editor.rotateBedBy(selectedBedId, 90);
    },
    onUnplaceSelected: () => {
      if (editor.selectedGreenhouseId) editor.greenhouse.unplace();
      else if (selectedBedId) editor.unplaceSelected();
    },
    onDeleteSelected: () => deleteSelection(params),
    onDuplicateSelected: () => duplicateSelection(params),
    onClearSelection: () => clearSelection(params),
    onFitToView: params.onFitToView,
    onSave: editor.save,
    canSave: editor.dirty && !isPlanLocked(placement.interaction?.state),
    isTransplantPlacing: params.isTransplantPlacing,
    onTransplantEscape: params.onTransplantEscape
  };
}

function commandsConfig({
  interaction,
  commands,
  isPlanVisible,
  ...sources
}: CommandShortcutsParams): UseLayoutKeyboardShortcutsConfig {
  return {
    mode: sources.editor.mode,
    setMode: () => undefined,
    isPlanVisible,
    commands,
    scopes: scopesFor(interaction.state, {
      isPlanVisible,
      isPatternBarVisible: sowingSurfacesFor(sources).patternBar
    })
  };
}

export function useLocationLayoutShortcuts(
  params: UseLocationLayoutShortcutsParams | CommandShortcutsParams
): void {
  useLayoutKeyboardShortcuts(
    params.interaction ? commandsConfig(params) : handlersConfig(params)
  );
}
