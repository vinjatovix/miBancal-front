import type { BedDuplicationDialogProps } from '../../../../components/beds/layout/BedDuplicationDialog/BedDuplicationDialog';
import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayersPopoverButtonProps } from '../../../../components/beds/visualizer/LayersPopoverButton';
import type { I18nKey } from '../../../../i18n/core/types';
import { addMenuBlockedKey } from './addMenuBlock';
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
  readonly hasPendingWork: boolean;
  readonly onSavePlanting: () => void;
  readonly onDiscardPlanting: () => void;
}): WorkspaceActionProps {
  const { editor, placement } = params;
  if (editor.mode === LAYOUT_MODES.plants) {
    return {
      dirty: params.hasPendingWork,
      saving: placement.isSaving,
      onSave: params.onSavePlanting,
      onDiscard: params.onDiscardPlanting,
      canUndo: placement.canUndo,
      onUndo: placement.undo,
      canRedo: placement.canRedo,
      onRedo: placement.redo
    };
  }
  const isPosition = editor.mode === LAYOUT_MODES.position;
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

export function resolveAddMenuBlockedKey(editor: LayoutEditor): I18nKey | null {
  return addMenuBlockedKey({
    isSavingPosition: editor.saving,
    hasPositionChanges: editor.dirty
  });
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
