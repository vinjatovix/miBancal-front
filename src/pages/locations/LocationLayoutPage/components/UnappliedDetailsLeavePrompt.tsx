import { useEffect, useState, type JSX } from 'react';

import type { CropDetailsView } from '../hooks/cropDetails/cropDetailsView';
import UnappliedDetailsDialog from './UnappliedDetailsDialog';

interface UnappliedDetailsLeavePromptProps {
  readonly cropDetails: Pick<CropDetailsView, 'form' | 'panel'>;
  readonly proceed: () => void;
  readonly reset: () => void;
}

export default function UnappliedDetailsLeavePrompt({
  cropDetails: { form, panel },
  proceed,
  reset
}: UnappliedDetailsLeavePromptProps): JSX.Element {
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCancelled, setIsCancelled] = useState(false);
  const canLeave = isAnswered && !form.hasUnapplied;

  useEffect(() => {
    if (canLeave) proceed();
  }, [canLeave, proceed]);

  const apply = () => {
    if (form.apply()) {
      setIsAnswered(true);
      return;
    }
    setIsCancelled(true);
    reset();
    panel.open();
  };

  return (
    <UnappliedDetailsDialog
      isOpen={form.hasUnapplied && !isCancelled}
      onApply={apply}
      onDiscard={() => {
        setIsAnswered(true);
        form.discard();
      }}
      onClose={reset}
    />
  );
}
