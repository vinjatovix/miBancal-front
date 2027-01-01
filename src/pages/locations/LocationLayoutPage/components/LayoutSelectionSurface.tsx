import type { JSX } from 'react';

import LayoutSelectionActionBar from '../../../../components/beds/layout/LayoutSelectionActionBar';
import { reminderBlockReason } from '../hooks/reminderBlockReason';
import { transplantBlockReason } from '../hooks/transplantBlockReason';
import { duplicateBlockReason } from '../hooks/cropDetails/duplicateBlockReason';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutSelectionReminder } from '../hooks/useLayoutSelectionReminder';
import LayoutSelectionReminderDialog from './LayoutSelectionReminderDialog';
import TransplantPlacementBarContainer from './TransplantPlacementBarContainer';

export interface LayoutSelectionSurfaceProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly selectionReminder: LayoutSelectionReminder;
  readonly showBar: boolean;
  readonly transplant?: LayoutTransplant;
  readonly locked?: boolean;
}

export default function LayoutSelectionSurface({
  placement,
  selectionReminder,
  showBar,
  transplant,
  locked = false
}: LayoutSelectionSurfaceProps): JSX.Element {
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
          reminderBlockedReason={reminderBlockReason(selectionReminder.plan)}
          onTransplant={transplant?.open}
          transplantBlockedReason={transplantBlockReason(transplant?.block)}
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
