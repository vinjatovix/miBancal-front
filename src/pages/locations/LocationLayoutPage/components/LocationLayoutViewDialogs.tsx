import type { ComponentProps, JSX, ReactNode } from 'react';

import BedDuplicationDialog from '../../../../components/beds/layout/BedDuplicationDialog/BedDuplicationDialog';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import type { BlockedNavigation } from '../../../../shared/components/UnsavedChangesGuard/UnsavedChangesGuard';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import { buildDuplicationDialogProps } from '../hooks/layoutWorkspaceActions';
import type { CropDetailsView } from '../hooks/cropDetails/cropDetailsView';
import type { GreenhouseManagement } from '../hooks/useGreenhouseManagement';
import type { useLayoutAddPanel } from '../hooks/useLayoutAddPanel';
import type { useLayoutBedDuplication } from '../hooks/useLayoutBedDuplication';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import {
  LEAVE_PROMPTS,
  type LayoutLeaveGuard
} from '../hooks/useLayoutLeaveGuard';
import type { useLayoutVisibilityControls } from '../hooks/useLayoutVisibilityControls';
import type { useLocationBedActions } from '../hooks/useLocationBedActions';
import BedPdfExportModal from './BedPdfExportModal/BedPdfExportModal';
import LayoutAddPanel from './LayoutAddPanel';
import LocationLayoutDialogs from './LocationLayoutDialogs';
import SavingLeavePrompt from './SavingLeavePrompt';
import UnappliedDetailsLeavePrompt from './UnappliedDetailsLeavePrompt';
import LocationLayoutPlantingDialogs, {
  type LocationLayoutPlantingDialogsProps
} from './LocationLayoutPlantingDialogs';

export interface LocationLayoutViewDialogsProps extends LocationLayoutPlantingDialogsProps {
  readonly locationId: string;
  readonly layout: LocationLayoutResponse;
  readonly editor: LayoutEditor;
  readonly selectedBed: ResolvedBed | undefined;
  readonly hasPendingPlanting: boolean;
  readonly leaveGuard: LayoutLeaveGuard;
  readonly cropDetails: CropDetailsView;
  readonly bedActions: ReturnType<typeof useLocationBedActions>;
  readonly bedDuplication: ReturnType<typeof useLayoutBedDuplication>;
  readonly greenhouses: GreenhouseManagement;
  readonly greenhouseCreation: ComponentProps<
    typeof LayoutAddPanel
  >['greenhouseCreation'];
  readonly addPanel: ReturnType<typeof useLayoutAddPanel>;
  readonly visibility: ReturnType<typeof useLayoutVisibilityControls>;
  readonly cropsByBed: ComponentProps<typeof BedPdfExportModal>['cropsByBed'];
  readonly plantNumbers: ComponentProps<
    typeof BedPdfExportModal
  >['plantNumbers'];
  readonly isExportOpen: boolean;
  readonly onCloseExport: () => void;
}

function leavePromptOf(
  { prompt, isSaving }: LayoutLeaveGuard,
  cropDetails: CropDetailsView
): ((navigation: BlockedNavigation) => ReactNode) | undefined {
  switch (prompt) {
    case LEAVE_PROMPTS.saving:
      return ({ proceed, reset }) => (
        <SavingLeavePrompt
          isSaving={isSaving}
          proceed={proceed}
          reset={reset}
        />
      );
    case LEAVE_PROMPTS.unapplied:
      return (navigation) => (
        <UnappliedDetailsLeavePrompt
          cropDetails={cropDetails}
          {...navigation}
        />
      );
    default:
      return undefined;
  }
}

export default function LocationLayoutViewDialogs({
  locationId,
  layout,
  editor,
  selectedBed,
  hasPendingPlanting,
  leaveGuard,
  cropDetails,
  bedActions,
  bedDuplication,
  greenhouses,
  greenhouseCreation,
  addPanel,
  transplant,
  transitions,
  associations,
  visibility,
  cropsByBed,
  plantNumbers,
  isExportOpen,
  onCloseExport
}: LocationLayoutViewDialogsProps): JSX.Element {
  return (
    <>
      <LayoutAddPanel
        panel={addPanel.panel}
        locationId={locationId}
        greenhouseCreation={greenhouseCreation}
        onClose={addPanel.close}
        onBedCreated={bedActions.handleBedCreated}
      />
      <LocationLayoutDialogs
        selectedBedId={selectedBed?.id ?? null}
        selectedBedName={selectedBed?.name ?? ''}
        discardOpen={editor.dirty && editor.discardOpen}
        leaveGuard={leaveGuard}
        pendingPrompt={t(
          hasPendingPlanting
            ? 'bed.placement.unsaved_message'
            : 'bed.layout.discard_message'
        )}
        renderLeavePrompt={leavePromptOf(leaveGuard, cropDetails)}
        onDiscardPendingChanges={transitions.discardPendingChanges}
        onUpdated={bedActions.refreshLayout}
        onConfirmDiscard={transitions.confirmDiscardPosition}
        onCancelDiscard={transitions.cancelDiscardPosition}
        greenhouseManagement={greenhouses}
        {...bedActions.dialogProps}
      />
      <BedDuplicationDialog
        {...buildDuplicationDialogProps(bedDuplication.duplication)}
      />
      <LocationLayoutPlantingDialogs
        transplant={transplant}
        transitions={transitions}
        associations={associations}
      />
      <BedPdfExportModal
        isOpen={isExportOpen}
        onClose={onCloseExport}
        layout={layout}
        placedBeds={editor.placedBeds}
        placedGreenhouses={editor.placedGreenhouses}
        cropsByBed={cropsByBed}
        plantNumbers={plantNumbers}
        effectiveNorthAngle={visibility.effectiveNorthAngle}
        activeGridLayers={visibility.activeGridLayers}
      />
    </>
  );
}
