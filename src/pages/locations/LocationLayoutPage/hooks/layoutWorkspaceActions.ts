import type { BedDuplicationDialogProps } from '../../../../components/beds/layout/BedDuplicationDialog/BedDuplicationDialog';
import type { LayersPopoverButtonProps } from '../../../../components/beds/visualizer/LayersPopoverButton';
import type { AddGreenhouseButtonProps } from '../components/AddGreenhouseButton';
import type { UseBedDuplicationReturn } from './useBedDuplication';
import type { useCropAssociationInspection } from './useCropAssociationInspection';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import type { useLayoutVisibilityControls } from './useLayoutVisibilityControls';

export interface WorkspaceActionProps {
  readonly dirty: boolean;
  readonly saving: boolean;
  readonly onSave: () => void;
  readonly onDiscard: () => void;
  readonly canUndo: boolean;
  readonly onUndo?: () => void;
  readonly canRedo: boolean;
  readonly onRedo?: () => void;
}

export function resolveWorkspaceActions(params: {
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly onDiscardPlanting: () => void;
}): WorkspaceActionProps {
  const { editor, placement, onDiscardPlanting } = params;
  if (editor.mode === 'plants') {
    return {
      dirty: placement.hasChanges,
      saving: placement.isSaving,
      onSave: () => void placement.save(),
      onDiscard: onDiscardPlanting,
      canUndo: placement.canUndo,
      onUndo: placement.undo,
      canRedo: placement.canRedo,
      onRedo: placement.redo
    };
  }
  const isPosition = editor.mode === 'position';
  return {
    dirty: editor.dirty,
    saving: editor.saving,
    onSave: editor.save,
    onDiscard: editor.promptDiscard,
    canUndo: isPosition ? editor.canUndo : false,
    onUndo: isPosition ? editor.undo : undefined,
    canRedo: isPosition ? editor.canRedo : false,
    onRedo: isPosition ? editor.redo : undefined
  };
}

export function buildLayersProps(
  visibility: ReturnType<typeof useLayoutVisibilityControls>,
  associations: ReturnType<typeof useCropAssociationInspection>,
  isMobile: boolean
): LayersPopoverButtonProps {
  return {
    showNames: visibility.showBedNames,
    onToggleNames: visibility.handleToggleShowNames,
    showDimensions: visibility.showDimensions,
    onToggleDimensions: visibility.handleToggleShowDimensions,
    showPlants: visibility.showPlants,
    onTogglePlants: visibility.handleToggleShowPlants,
    showCardinalOrientation: visibility.showCardinalOrientation,
    onToggleCardinalOrientation: visibility.handleToggleShowCardinalOrientation,
    showGrids: visibility.showGrids,
    onToggleGrids: visibility.handleToggleGrids,
    activeGridLayers: visibility.activeGridLayers,
    onToggleGridLayer: visibility.handleToggleGridLayer,
    showAssociations: associations.showAssociations,
    onToggleAssociations: associations.toggleAssociations,
    associationFilterMode: associations.associationFilterMode,
    onSelectAssociationFilterMode: associations.setAssociationFilterMode,
    isMobile
  };
}

export function buildAddGreenhouseProps(
  editor: LayoutEditor,
  isPlano: boolean,
  onAddGreenhouse: () => void
): AddGreenhouseButtonProps | undefined {
  if (!isPlano || editor.mode === 'plants') return undefined;
  return {
    hasPositionChanges: editor.dirty,
    isSavingPosition: editor.saving,
    onAddGreenhouse
  };
}

export function buildDuplicationDialogProps(
  duplication: UseBedDuplicationReturn
): BedDuplicationDialogProps {
  return {
    phase: duplication.phase,
    bedName: duplication.bedName,
    hasLiveCrops: duplication.hasLiveCrops,
    errorMessage: duplication.errorMessage,
    onConfirm: (request) => void duplication.confirm(request),
    onClose: duplication.close
  };
}
