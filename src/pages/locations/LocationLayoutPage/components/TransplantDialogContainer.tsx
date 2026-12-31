import type { JSX } from 'react';

import TransplantDialog from '../../../../components/beds/layout/TransplantDialog/TransplantDialog';
import TransplantPendingDialog from '../../../../components/beds/layout/TransplantDialog/TransplantPendingDialog';
import TransplantResult from '../../../../components/beds/layout/TransplantDialog/TransplantResult';
import { SEEDBED_TYPE } from '../../../../types/Bed/Bed';
import { transplantFailureMessage } from '../hooks/transplantFailureFeedback';
import { PENDING_CHOICES } from '../hooks/transplantPending';
import { findDestination, TRANSPLANT_PHASES } from '../hooks/transplantSession';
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
  if (session && phase === TRANSPLANT_PHASES.resolvingPending) {
    return (
      <TransplantPendingDialog
        placed={session.placement.positions.size}
        pending={session.placement.pending.length}
        origin={transplant.pendingOrigin}
        onLeave={() => transplant.resolvePending(PENDING_CHOICES.leave)}
        onBring={() => transplant.resolvePending(PENDING_CHOICES.bring)}
        onKeepPlacing={transplant.keepPlacing}
      />
    );
  }
  const isChoosing =
    phase === TRANSPLANT_PHASES.choosing ||
    submittingFrom === TRANSPLANT_PHASES.choosing;
  if (!session || !isChoosing) return null;
  const { destinations } = transplant;
  const selectedId = session.destination?.id ?? null;
  const selected = findDestination(destinations.groups, selectedId);
  return (
    <TransplantDialog
      isOpen
      plan={session.plan}
      day={session.day}
      dayError={session.dayError}
      destinationPlacement={selected?.placement ?? null}
      destinationList={{
        groups: destinations.groups,
        hasMatches: destinations.hasMatches,
        isLoading: destinations.isLoading,
        error: destinations.query.error,
        onRetry: () => void destinations.query.refetch(),
        search: destinations.search,
        onSearchChange: destinations.setSearch,
        selectedId,
        onSelect: transplant.chooseDestination
      }}
      isPrickingOut={selected?.bedType === SEEDBED_TYPE}
      isSubmitting={phase === TRANSPLANT_PHASES.submitting}
      failureMessage={transplantFailureMessage(session.failure)}
      onDayChange={transplant.setDay}
      onCancel={transplant.cancel}
      onPlace={transplant.startPlacing}
      onLeaveUnplaced={transplant.leaveUnplaced}
    />
  );
}
