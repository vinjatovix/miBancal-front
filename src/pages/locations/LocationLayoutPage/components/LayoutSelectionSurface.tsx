import type { JSX } from 'react';

import LayoutSelectionActionBar from '../../../../components/beds/layout/LayoutSelectionActionBar';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import {
  SELECTION_REMINDER_BLOCKS,
  type SelectionReminderBlock
} from '../hooks/selectionReminderPlan';
import { transplantBlockReason } from '../hooks/transplantBlockReason';
import { duplicateBlockReason } from '../hooks/cropDetails/duplicateBlockReason';
import type { CropDetailsPanel } from '../hooks/cropDetails/useCropDetailsPanel';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutSelectionReminder } from '../hooks/useLayoutSelectionReminder';
import LayoutSelectionReminderDialog from './LayoutSelectionReminderDialog';
import TransplantPlacementBarContainer from './TransplantPlacementBarContainer';

type ReminderBlock = Exclude<
  SelectionReminderBlock,
  typeof SELECTION_REMINDER_BLOCKS.empty
>;
const REMINDER_BLOCK_KEYS: Record<ReminderBlock, I18nKey> = {
  [SELECTION_REMINDER_BLOCKS.severalBeds]:
    'bed.layout.reminder_blocked.severalBeds',
  [SELECTION_REMINDER_BLOCKS.unsaved]: 'bed.layout.reminder_blocked.unsaved',
  [SELECTION_REMINDER_BLOCKS.notLiving]: 'bed.layout.reminder_blocked.notLiving'
};

export interface LayoutSelectionSurfaceProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly selectionReminder: LayoutSelectionReminder;
  readonly showBar: boolean;
  readonly transplant?: LayoutTransplant;
  readonly locked?: boolean;
  readonly detailsPanel?: CropDetailsPanel;
}

function detailsToggleOf(panel: CropDetailsPanel) {
  return {
    isExpanded: panel.isOpen,
    opensDialog: panel.isSheet,
    onToggle: panel.isOpen ? panel.close : panel.open
  };
}

export default function LayoutSelectionSurface({
  placement,
  selectionReminder,
  showBar,
  transplant,
  locked = false,
  detailsPanel
}: LayoutSelectionSurfaceProps): JSX.Element {
  const { plan: reminderPlan } = selectionReminder;
  const reminderBlockedReason =
    reminderPlan.ok || reminderPlan.reason === SELECTION_REMINDER_BLOCKS.empty
      ? undefined
      : t(REMINDER_BLOCK_KEYS[reminderPlan.reason]);

  if (transplant?.isPlacing) {
    return <TransplantPlacementBarContainer transplant={transplant} />;
  }

  return (
    <>
      {showBar && (
        <LayoutSelectionActionBar
          count={placement.selectedCropCount}
          onDuplicate={() => placement.duplicateSelectedCrops()}
          duplicateBlockedReason={duplicateBlockReason(
            placement.cropDetails.status
          )}
          onDelete={() => placement.deleteSelectedCrops()}
          onClear={placement.clearSelection}
          disabled={isPlanLocked(placement.interaction?.state) || locked}
          selectedCrops={placement.selectedCrops.map((crop) => ({
            name: crop.commonName,
            status: crop.growthStatus
          }))}
          onChangeCropStatus={placement.changeSelectedCropsStatus}
          onRetire={placement.retirement.open}
          canRetire={placement.retirement.canRetire}
          onCreateReminder={selectionReminder.open}
          reminderBlockedReason={reminderBlockedReason}
          onTransplant={transplant?.open}
          transplantBlockedReason={transplantBlockReason(transplant?.block)}
          transplantButtonRef={transplant?.transplantButtonRef}
          barRef={transplant?.selectionBarRef}
          detailsToggle={detailsPanel && detailsToggleOf(detailsPanel)}
          countButtonRef={detailsPanel?.countButtonRef}
        />
      )}
      {selectionReminder.selection && (
        <LayoutSelectionReminderDialog
          selection={selectionReminder.selection}
          onClose={selectionReminder.close}
        />
      )}
    </>
  );
}
