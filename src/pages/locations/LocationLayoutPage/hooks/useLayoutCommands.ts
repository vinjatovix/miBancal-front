import type { RefObject } from 'react';

import type { BedAction } from '../../../../components/beds/layout/bedActionItems';
import {
  LAYOUT_SHORTCUT_IDS as IDS,
  type LayoutShortcutId
} from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import {
  LAYOUT_MODES,
  type LayoutMode,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { BedViewportState } from '../../../../components/beds/visualizer/hooks/useBedViewport';
import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import { areToolsLocked } from './interaction/interactionView';
import { canStartSaving, isPlanLocked } from './interaction/planSaving';
import { useInteractionEscape } from './interaction/useInteractionCancel';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import {
  command,
  selectionCommands,
  toolCommands,
  type LayoutCommand
} from './layoutCommandGroups';
import type { WorkspaceActionProps } from './layoutWorkspaceActions';
import { selectedBedActions } from './selectedBedActions';
import { sowingSurfaceInputFor, resolveSowingSurfaces } from './sowingSurfaces';
import {
  useGreenhouseCanvasProps,
  type GreenhouseDialogOpeners
} from './useGreenhouseCanvasProps';
import type { useLayoutBedDuplication } from './useLayoutBedDuplication';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import type { LayoutSelectionReminder } from './useLayoutSelectionReminder';
import type { LayoutViewSurfaces } from './useLayoutViewSurfaces';
import type { useLocationBedActions } from './useLocationBedActions';

type FocusedElementShortcutId =
  | typeof IDS.moveFocusedBed
  | typeof IDS.turnBack
  | typeof IDS.turnForward
  | typeof IDS.rotateFocusedGreenhouse;

export type LayoutCommands = Readonly<
  Record<Exclude<LayoutShortcutId, FocusedElementShortcutId>, LayoutCommand>
>;

export interface UseLayoutCommandsParams {
  readonly interaction: LayoutInteraction;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly selectedBed: ResolvedBed | undefined;
  readonly bedActions: Pick<
    ReturnType<typeof useLocationBedActions>,
    'setIsEditOpen' | 'setIsDeleteOpen'
  >;
  readonly bedDuplication: Pick<
    ReturnType<typeof useLayoutBedDuplication>,
    'onDuplicate' | 'blockedReason' | 'isRunning'
  >;
  readonly greenhouseDialogs: GreenhouseDialogOpeners;
  readonly selectionReminder: LayoutSelectionReminder;
  readonly viewSurfaces: LayoutViewSurfaces;
  readonly workspaceActions: WorkspaceActionProps;
  readonly isMobile: boolean;
  readonly onViewAnomalies?: () => void;
  readonly onModeChange: (mode: LayoutMode) => void;
  readonly onFitToView: () => void;
  readonly viewport: Pick<BedViewportState, 'zoomIn' | 'zoomOut'>;
  readonly onToggleFullscreen: () => void;
  readonly onExportPdf: () => void;
  readonly layersTriggerRef: RefObject<HTMLButtonElement | null>;
  readonly addTriggerRef: RefObject<HTMLButtonElement | null>;
  readonly cancelPendingPresses: () => void;
  readonly isSavingNorth: boolean;
}

const NOTHING = (): void => undefined;

function actionCommand(
  actions: readonly BedAction[],
  id: LayoutShortcutId,
  isDisabled: boolean
): LayoutCommand {
  const action = actions.find(({ shortcut }) => shortcut === id);
  return command(
    action?.onSelect ?? NOTHING,
    isDisabled || !action || action.disabledReason !== undefined
  );
}

function itemCommands(
  {
    interaction,
    editor,
    selectedBed,
    bedActions,
    bedDuplication,
    isMobile,
    onViewAnomalies
  }: UseLayoutCommandsParams,
  greenhouseActions: readonly BedAction[]
) {
  const isSavingBar = isMobile && isPlanLocked(interaction.state);
  const actions = selectedBedActions({
    editor,
    bedActions,
    selectedBed,
    onViewAnomalies,
    onDuplicateBed: bedDuplication.onDuplicate,
    duplicateDisabledReason: bedDuplication.blockedReason
  });
  const bed = (id: LayoutShortcutId) =>
    actionCommand(actions, id, isSavingBar || bedDuplication.isRunning);
  const greenhouse = (id: LayoutShortcutId) =>
    actionCommand(greenhouseActions, id, isSavingBar);
  return {
    [IDS.readAnomalies]: bed(IDS.bedAnomalies),
    [IDS.rotateBed]: bed(IDS.rotateBed),
    [IDS.unplaceBed]: bed(IDS.unplaceBed),
    [IDS.editBed]: bed(IDS.editBed),
    [IDS.duplicateBed]: bed(IDS.duplicateBed),
    [IDS.bedAnomalies]: bed(IDS.bedAnomalies),
    [IDS.deleteBed]: bed(IDS.deleteBed),
    [IDS.editGreenhouse]: greenhouse(IDS.editGreenhouse),
    [IDS.rotateGreenhouse]: greenhouse(IDS.rotateGreenhouse),
    [IDS.unplaceGreenhouse]: greenhouse(IDS.unplaceGreenhouse),
    [IDS.deleteGreenhouse]: greenhouse(IDS.deleteGreenhouse)
  };
}

function planCommands({
  interaction,
  workspaceActions: actions,
  isSavingNorth,
  onModeChange,
  onFitToView
}: UseLayoutCommandsParams) {
  const mode = (target: LayoutMode) => command(() => onModeChange(target));
  return {
    [IDS.readMode]: mode(LAYOUT_MODES.read),
    [IDS.positionMode]: mode(LAYOUT_MODES.position),
    [IDS.plantsMode]: mode(LAYOUT_MODES.plants),
    [IDS.fitToView]: command(onFitToView),
    [IDS.save]: command(
      actions.onSave,
      !actions.dirty ||
        actions.saving ||
        isSavingNorth ||
        !canStartSaving(interaction.state)
    ),
    [IDS.undo]: command(actions.onUndo ?? NOTHING, !actions.canUndo),
    [IDS.redo]: command(actions.onRedo ?? NOTHING, !actions.canRedo)
  };
}

function buttonCommands(
  {
    editor,
    viewport,
    onToggleFullscreen,
    onExportPdf,
    layersTriggerRef,
    addTriggerRef
  }: UseLayoutCommandsParams,
  isLocked: boolean
) {
  return {
    [IDS.zoomIn]: command(viewport.zoomIn),
    [IDS.zoomOut]: command(viewport.zoomOut),
    [IDS.layers]: command(() => layersTriggerRef.current?.click()),
    [IDS.fullscreen]: command(onToggleFullscreen),
    [IDS.exportPdf]: command(onExportPdf, editor.placedBeds.length === 0),
    [IDS.addElement]: command(() => addTriggerRef.current?.click(), isLocked),
    [IDS.gridSnap]: command(editor.toggleGridSnap, isLocked),
    [IDS.neighborSnap]: command(editor.toggleNeighborSnap, isLocked)
  };
}

export function useLayoutCommands(
  params: UseLayoutCommandsParams
): LayoutCommands {
  const { interaction, editor, placement, selectedBed, viewSurfaces } = params;
  const isLocked = isPlanLocked(interaction.state);
  const { greenhouseActions = [] } = useGreenhouseCanvasProps(
    editor,
    isLocked,
    params.greenhouseDialogs
  );
  const escape = useInteractionEscape({
    interaction,
    cancelPendingPresses: params.cancelPendingPresses,
    placeMany: editor.placeMany,
    escapeTransplant: viewSurfaces.transplant.escape,
    clearSelection: placement.clearSelection,
    deselectItem: editor.deselectBed
  });
  const surfaceInput = sowingSurfaceInputFor({
    editor,
    placement,
    selectedBed
  });
  const surfaces = resolveSowingSurfaces(surfaceInput);
  const { allowsBrushPatterns } = plantingRulesFor(surfaceInput.activeBedType);
  const areToolsBlocked = isLocked || areToolsLocked(interaction.state);

  return {
    ...planCommands(params),
    ...buttonCommands(params, isLocked),
    ...itemCommands(params, greenhouseActions),
    ...selectionCommands(params, surfaces.selectionBar, areToolsBlocked),
    ...toolCommands(
      params,
      surfaces.patternBar,
      allowsBrushPatterns,
      areToolsBlocked
    ),
    [IDS.escape]: command(escape)
  };
}
