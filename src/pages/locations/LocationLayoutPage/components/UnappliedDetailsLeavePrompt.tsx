import { useEffect, useRef } from 'react';

import type { CropDetailsView } from '../hooks/cropDetails/cropDetailsView';

interface UnappliedDetailsLeavePromptProps {
  readonly cropDetails: Pick<CropDetailsView, 'form' | 'panel'>;
  readonly proceed: () => void;
  readonly reset: () => void;
}

export default function UnappliedDetailsLeavePrompt({
  cropDetails: { form, panel },
  proceed,
  reset
}: UnappliedDetailsLeavePromptProps): null {
  const { hasUnapplied, apply } = form;
  const { open } = panel;
  const isAppliedRef = useRef(false);

  useEffect(() => {
    if (!hasUnapplied) {
      if (isAppliedRef.current) proceed();
      return;
    }
    if (isAppliedRef.current) return;
    isAppliedRef.current = true;
    if (apply()) return;
    reset();
    open();
  }, [hasUnapplied, apply, proceed, reset, open]);

  return null;
}
