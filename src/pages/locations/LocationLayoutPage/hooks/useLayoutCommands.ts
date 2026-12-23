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
import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS,
  type BrushPatternType,
  type PlantingToolMode
} from '../../../../types/PlantInstance/brushSelectionTypes';
import {
  areToolsLocked,
  isGestureInProgress
} from './interaction/interactionView';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import { useInteractionEscape } from './interaction/useInteractionCancel';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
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

export interface LayoutCommand {
  readonly run: () => void;
  readonly isBlocked: boolean;
}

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
  readonly onViewAnomalies: () => void;
  readonly onModeChange: (mode: LayoutMode) => void;
  readonly onFitToView: () => void;
  readonly cancelPendingPresses: () => void;
}

const NOTHING = (): void => undefined;

function command(run: () => void, isBlocked = false): LayoutCommand {
  return { run, isBlocked };
}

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
    editor,
    selectedBed,
    bedActions,
    bedDuplication,
    isMobile,
    onViewAnomalies
  }: UseLayoutCommandsParams,
  greenhouseActions: readonly BedAction[]
) {
  const isSavingBar = isMobile && editor.saving;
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

function selectionCommands(
  { placement, selectionReminder, viewSurfaces }: UseLayoutCommandsParams,
  isBarVisible: boolean,
  isLocked: boolean
) {
  const { retirement } = placement;
  const { transplant } = viewSurfaces;
  const isDisabled = isLocked || placement.selectedCropCount === 0;
  const isBarBlocked = isDisabled || !isBarVisible;
  const isDuplicateBlocked = placement.duplicateBlockedReason !== undefined;
  const duplicate = () => placement.duplicateSelectedCrops();
  return {
    [IDS.createReminder]: command(
      selectionReminder.open,
      isBarBlocked || !selectionReminder.plan.ok
    ),
    [IDS.transplantCrops]: command(
      transplant.open,
      isBarBlocked || transplant.block !== null
    ),
    [IDS.retireCrops]: command(
      retirement.open,
      isBarBlocked || !retirement.canRetire
    ),
    [IDS.duplicateCrops]: command(
      duplicate,
      isBarBlocked || isDuplicateBlocked
    ),
    [IDS.duplicateBrushCrops]: command(
      duplicate,
      isDisabled || isDuplicateBlocked
    ),
    [IDS.deleteCrops]: command(
      () => placement.deleteSelectedCrops(),
      isDisabled
    )
  };
}

function toolCommands(
  { placement, interaction, cancelPendingPresses }: UseLayoutCommandsParams,
  isPatternBarVisible: boolean,
  allowsPatterns: boolean,
  isLocked: boolean
) {
  const tool = (mode: PlantingToolMode) =>
    command(() => placement.setToolMode(mode), isLocked);
  const pattern = (type: BrushPatternType) =>
    command(
      () => placement.setBrushPattern(type),
      isLocked || !isPatternBarVisible
    );
  const chooseIndividualBrush = () => {
    cancelPendingPresses();
    interaction.dispatch({
      type: INTERACTION_EVENTS.brushSelected,
      pattern: allowsPatterns ? BRUSH_PATTERNS.individual : undefined
    });
  };
  return {
    [IDS.selectTool]: tool(PLANTING_TOOLS.select),
    [IDS.brushTool]: tool(PLANTING_TOOLS.brush),
    [IDS.individualBrush]: command(chooseIndividualBrush, isLocked),
    [IDS.individualPattern]: pattern(BRUSH_PATTERNS.individual),
    [IDS.singleRowPattern]: pattern(BRUSH_PATTERNS.singleRow),
    [IDS.doubleRowPattern]: pattern(BRUSH_PATTERNS.doubleRow),
    [IDS.staggeredPattern]: pattern(BRUSH_PATTERNS.staggeredTriangle)
  };
}

function planCommands({
  interaction,
  workspaceActions: actions,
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
      !actions.dirty || actions.saving || isGestureInProgress(interaction.state)
    ),
    [IDS.undo]: command(actions.onUndo ?? NOTHING, !actions.canUndo),
    [IDS.redo]: command(actions.onRedo ?? NOTHING, !actions.canRedo)
  };
}

export function useLayoutCommands(
  params: UseLayoutCommandsParams
): LayoutCommands {
  const { interaction, editor, placement, selectedBed, viewSurfaces } = params;
  const { greenhouseActions = [] } = useGreenhouseCanvasProps(
    editor,
    params.greenhouseDialogs
  );
  const escape = useInteractionEscape({
    interaction,
    isSaving: placement.isSaving,
    cancelPendingPresses: params.cancelPendingPresses,
    placeMany: editor.placeMany,
    escapeTransplant: viewSurfaces.transplant.escape,
    endPlacement: viewSurfaces.unplaced.cancel,
    deselectItem: editor.deselectBed
  });
  const surfaceInput = sowingSurfaceInputFor({
    editor,
    placement,
    selectedBed
  });
  const surfaces = resolveSowingSurfaces(surfaceInput);
  const { allowsBrushPatterns } = plantingRulesFor(surfaceInput.activeBedType);
  const isLocked = placement.isSaving || areToolsLocked(interaction.state);

  return {
    ...planCommands(params),
    ...itemCommands(params, greenhouseActions),
    ...selectionCommands(params, surfaces.selectionBar, isLocked),
    ...toolCommands(params, surfaces.patternBar, allowsBrushPatterns, isLocked),
    [IDS.escape]: command(escape)
  };
}
