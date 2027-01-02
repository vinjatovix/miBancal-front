import type { LayoutMode } from '../../../../components/beds/layout/utils/layoutTypes';
import { TOAST_VARIANTS } from '../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../shared/toast/useToast';
import type { CropDetailsView } from './cropDetails/cropDetailsView';
import { guardedPlacement } from './cropDetails/guardedPlacement';
import { PLAN_ACTIONS } from './cropDetails/planActions';
import { buildPlanCommands } from './cropDetails/planCommands';
import { useCropDetailsForm } from './cropDetails/useCropDetailsForm';
import { useCropDetailsPanel } from './cropDetails/useCropDetailsPanel';
import { useGuardedPlanActions } from './cropDetails/useGuardedPlanActions';
import type { UnappliedDetails } from './cropDetails/useUnappliedDetails';
import { usePlanLock } from './interaction/usePlanLock';
import { resolveWorkspaceActions } from './layoutWorkspaceActions';
import {
  useLayoutCommands,
  type UseLayoutCommandsParams
} from './useLayoutCommands';
import {
  useLayoutModeTransitions,
  type UseLayoutModeTransitionsParams
} from './useLayoutModeTransitions';
import { useLayoutSelectionReminder } from './useLayoutSelectionReminder';
import type { LayoutViewSurfaces } from './useLayoutViewSurfaces';
import { useLocationLayoutShortcuts } from './useLocationLayoutShortcuts';

interface UseLayoutPlanActionsParams extends Omit<
  UseLayoutCommandsParams,
  'selectionReminder' | 'workspaceActions' | 'onModeChange'
> {
  readonly modeController: UseLayoutModeTransitionsParams['modeController'];
  readonly cancelGesture: () => void;
  readonly frameBed: (bedId: string) => void;
  readonly isPlanVisible: boolean;
  readonly unapplied: UnappliedDetails;
}

export function useLayoutPlanActions({
  modeController,
  cancelGesture,
  frameBed,
  isPlanVisible,
  unapplied,
  ...sources
}: UseLayoutPlanActionsParams) {
  const { interaction, editor, selectedBed, viewSurfaces } = sources;
  const transitions = useLayoutModeTransitions({
    interaction,
    cancelGesture,
    editor,
    placement: sources.placement,
    modeController,
    selectedBedId: selectedBed?.id ?? null,
    discardUnappliedDetails: unapplied.discardForm
  });
  const { showToast } = useToastActions();
  const form = useCropDetailsForm({
    state: unapplied.formState,
    selected: sources.placement.cropDetails,
    today: sources.placement.sowingDay.today,
    correctCrops: sources.placement.correctCrops
  });
  const panel = useCropDetailsPanel(
    sources.isMobile,
    sources.placement.cropDetails.cropIds.size > 0
  );
  const planCommands = buildPlanCommands({
    interaction,
    placement: sources.placement,
    transplant: viewSurfaces.transplant,
    frameBed,
    changeMode: transitions.handleModeChange,
    closeSheet: panel.close,
    notify: (message) =>
      showToast({ message, variant: TOAST_VARIANTS.warning }),
    isMobile: sources.isMobile
  });
  const request = useGuardedPlanActions({
    unapplied,
    form,
    commands: planCommands,
    onApplyFailed: panel.open
  });
  const placement = guardedPlacement(sources.placement, form, request);
  const guardedSurfaces: LayoutViewSurfaces = {
    ...viewSurfaces,
    transplant: {
      ...viewSurfaces.transplant,
      open: () => request({ kind: PLAN_ACTIONS.transplant })
    }
  };
  const changeMode = (mode: LayoutMode) => {
    if (mode !== editor.mode) request({ kind: PLAN_ACTIONS.changeMode, mode });
  };
  const workspaceActions = resolveWorkspaceActions({
    interaction,
    isSavingNorth: sources.isSavingNorth,
    editor,
    placement,
    onSavePlanting: () => request({ kind: PLAN_ACTIONS.save }),
    onDiscardPlanting: transitions.openDiscardPlanting
  });
  const selectionReminder = useLayoutSelectionReminder({
    selectedCrops: placement.selectedCrops,
    beds: editor.placedBeds,
    isLocked: usePlanLock(interaction)
  });
  const commands = useLayoutCommands({
    ...sources,
    placement,
    viewSurfaces: guardedSurfaces,
    selectionReminder,
    workspaceActions,
    onModeChange: changeMode
  });
  useLocationLayoutShortcuts({
    interaction,
    commands,
    editor,
    placement,
    selectedBed,
    isPlanVisible
  });

  const cropDetails: CropDetailsView = {
    form,
    panel: {
      ...panel,
      close: () => request({ kind: PLAN_ACTIONS.closeSheet })
    },
    closePanelThen: (onClosed) =>
      request({ kind: PLAN_ACTIONS.closeSheet, onClosed })
  };

  return {
    placement,
    hasPlanChanges: sources.placement.hasChanges,
    viewSurfaces: guardedSurfaces,
    transitions,
    changeMode,
    workspaceActions,
    selectionReminder,
    cropDetails
  };
}
