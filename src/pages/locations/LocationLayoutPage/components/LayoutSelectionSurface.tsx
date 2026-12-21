import type { JSX } from 'react';

import LayoutSelectionActionBar from '../../../../components/beds/layout/LayoutSelectionActionBar';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/transplant';
import type { SelectionReminderBlock } from '../hooks/selectionReminderPlan';
import type { TransplantBlock } from '../hooks/transplantPlan';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import { useLayoutSelectionReminder } from '../hooks/useLayoutSelectionReminder';
import LayoutSelectionReminderDialog from './LayoutSelectionReminderDialog';
import TransplantPlacementBarContainer from './TransplantPlacementBarContainer';

type ReminderBlock = Exclude<SelectionReminderBlock, 'empty'>;
const REMINDER_BLOCK_KEYS: Record<ReminderBlock, I18nKey> = {
  severalBeds: 'bed.layout.reminder_blocked.severalBeds',
  unsaved: 'bed.layout.reminder_blocked.unsaved',
  notLiving: 'bed.layout.reminder_blocked.notLiving'
};

const TRANSPLANT_BLOCK_KEYS: Record<
  Exclude<TransplantBlock, 'empty'>,
  I18nKey
> = {
  unsaved: 'transplant.block.unsaved',
  noCandidates: 'transplant.block.no_candidates'
};

export interface LayoutSelectionSurfaceProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly beds: readonly ResolvedBed[];
  readonly showBar: boolean;
  readonly transplant?: LayoutTransplant;
}

function transplantBlockedReason(
  transplant: LayoutTransplant | undefined
): string | undefined {
  const block = transplant?.block;
  return block && block !== 'empty'
    ? t(TRANSPLANT_BLOCK_KEYS[block])
    : undefined;
}

export default function LayoutSelectionSurface({
  placement,
  beds,
  showBar,
  transplant
}: LayoutSelectionSurfaceProps): JSX.Element {
  const selectionReminder = useLayoutSelectionReminder({
    selectedCrops: placement.actionCrops,
    beds
  });
  const { plan: reminderPlan } = selectionReminder;
  const reminderBlockedReason =
    reminderPlan.ok || reminderPlan.reason === 'empty'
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
          onDelete={() => placement.deleteSelectedCrops()}
          onClear={placement.clearSelection}
          disabled={placement.isSaving}
          selectedCrops={placement.actionCrops.map((crop) => ({
            name: crop.commonName,
            status: crop.growthStatus
          }))}
          onChangeCropStatus={placement.changeSelectedCropsStatus}
          onRetire={placement.retirement.open}
          canRetire={placement.retirement.canRetire}
          onCreateReminder={selectionReminder.open}
          reminderBlockedReason={reminderBlockedReason}
          duplicateBlockedReason={placement.duplicateBlockedReason}
          onTransplant={transplant?.open}
          transplantBlockedReason={transplantBlockedReason(transplant)}
          transplantButtonRef={transplant?.transplantButtonRef}
          barRef={transplant?.selectionBarRef}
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
