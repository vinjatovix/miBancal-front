import type { JSX } from 'react';

import TransplantDialog from '../../../../components/beds/layout/TransplantDialog/TransplantDialog';
import { transplantFailureMessage } from '../hooks/transplantFailureFeedback';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';

export interface TransplantDialogContainerProps {
  readonly transplant: LayoutTransplant;
}

export default function TransplantDialogContainer({
  transplant
}: TransplantDialogContainerProps): JSX.Element | null {
  const session = transplant.draft;
  const { phase, outcome } = transplant;
  const isChoosing =
    phase === 'choosing' ||
    (phase === 'submitting' && session?.returnPhase === 'choosing');
  const isDone = phase === 'done' && outcome !== null;
  if (!session || !(isChoosing || isDone)) return null;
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
        isLoading: destinations.query.isPending,
        error: destinations.query.error,
        onRetry: () => void destinations.query.refetch(),
        search: destinations.search,
        onSearchChange: destinations.setSearch,
        selectedId: session.destination?.id ?? null,
        onSelect: transplant.chooseDestination
      }}
      isSubmitting={phase === 'submitting'}
      failureMessage={transplantFailureMessage(session.failure)}
      onDayChange={transplant.setDay}
      onModeChange={transplant.setMode}
      onCancel={transplant.cancel}
      onPlace={transplant.startPlacing}
      onConfirm={transplant.submit}
      result={isDone ? { outcome, onClose: transplant.closeResult } : null}
    />
  );
}
