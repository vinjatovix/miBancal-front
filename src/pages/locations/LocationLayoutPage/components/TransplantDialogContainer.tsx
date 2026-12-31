import type { JSX } from 'react';

import TransplantDialog from '../../../../components/beds/layout/TransplantDialog/TransplantDialog';
import TransplantResult from '../../../../components/beds/layout/TransplantDialog/TransplantResult';
import { SEEDBED_TYPE } from '../../../../types/Bed/Bed';
import { transplantFailureMessage } from '../hooks/transplantFailureFeedback';
import { TRANSPLANT_PHASES } from '../hooks/transplantSession';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';

export interface TransplantDialogContainerProps {
  readonly transplant: LayoutTransplant;
}

export default function TransplantDialogContainer({
  transplant
}: TransplantDialogContainerProps): JSX.Element | null {
  const session = transplant.draft;
  const { phase, outcome, submittingFrom } = transplant;
  if (outcome) {
    return (
      <TransplantResult outcome={outcome} onClose={transplant.closeResult} />
    );
  }
  const isChoosing =
    phase === TRANSPLANT_PHASES.choosing ||
    submittingFrom === TRANSPLANT_PHASES.choosing;
  if (!session || !isChoosing) return null;
  const { destinations } = transplant;
  return (
    <TransplantDialog
      isOpen
      plan={session.plan}
      day={session.day}
      dayError={session.dayError}
      mode={session.mode}
      destinationPlacement={session.destination?.placement ?? null}
      destinationList={{
        groups: destinations.groups,
        isLoading: destinations.isLoading,
        error: destinations.query.error,
        onRetry: () => void destinations.query.refetch(),
        search: destinations.search,
        onSearchChange: destinations.setSearch,
        selectedId: session.destination?.id ?? null,
        onSelect: transplant.chooseDestination
      }}
      isPrickingOut={session.destination?.bedType === SEEDBED_TYPE}
      isSubmitting={phase === TRANSPLANT_PHASES.submitting}
      failureMessage={transplantFailureMessage(session.failure)}
      onDayChange={transplant.setDay}
      onModeChange={transplant.setMode}
      onCancel={transplant.cancel}
      onPlace={transplant.startPlacing}
      onConfirm={transplant.submit}
    />
  );
}
