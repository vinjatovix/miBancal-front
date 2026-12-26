import type { JSX } from 'react';

import TransplantPlacementBar from '../../../../components/beds/layout/TransplantPlacementBar';
import { transplantFailureMessage } from '../hooks/transplantFailureFeedback';
import { TRANSPLANT_PHASES } from '../hooks/transplantSession';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';

export interface TransplantPlacementBarContainerProps {
  readonly transplant: LayoutTransplant;
}

export default function TransplantPlacementBarContainer({
  transplant
}: TransplantPlacementBarContainerProps): JSX.Element | null {
  const session = transplant.draft;
  if (!session) return null;
  const names = new Map(
    session.plan.items.map((crop) => [crop.id, crop.commonName])
  );
  const pending = session.placement.pending.map((id) => ({
    id,
    name: names.get(id) ?? ''
  }));
  const conflicts = [...session.placement.conflicts].map(([id, kind]) => ({
    id,
    name: names.get(id) ?? '',
    kind
  }));
  return (
    <TransplantPlacementBar
      bedName={session.destination?.name ?? ''}
      pending={pending}
      conflicts={conflicts}
      isSubmitting={transplant.phase === TRANSPLANT_PHASES.submitting}
      failureMessage={transplantFailureMessage(session.failure)}
      onChangeDestination={transplant.backToChoosing}
      onCancel={transplant.cancel}
      onConfirm={transplant.submit}
    />
  );
}
