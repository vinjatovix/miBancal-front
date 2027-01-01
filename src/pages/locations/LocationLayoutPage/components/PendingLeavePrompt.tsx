import { useEffect, useRef, type JSX } from 'react';

import { CancelConfirmModal } from '../../../../shared/components/Modal/CancelConfirmModal';

interface PendingLeavePromptProps {
  readonly prompt: string;
  readonly isNothingLeft: boolean;
  readonly onDiscard: () => void;
  readonly proceed: () => void;
  readonly reset: () => void;
}

export default function PendingLeavePrompt({
  prompt,
  isNothingLeft,
  onDiscard,
  proceed,
  reset
}: PendingLeavePromptProps): JSX.Element {
  const isAnsweredRef = useRef(false);

  const answer = (respond: () => void) => {
    if (isAnsweredRef.current) return;
    isAnsweredRef.current = true;
    respond();
  };

  useEffect(() => {
    if (!isNothingLeft || isAnsweredRef.current) return;
    isAnsweredRef.current = true;
    proceed();
  }, [isNothingLeft, proceed]);

  return (
    <CancelConfirmModal
      isOpen={!isNothingLeft}
      prompt={prompt}
      onConfirm={() =>
        answer(() => {
          onDiscard();
          proceed();
        })
      }
      onCancel={() => answer(reset)}
    />
  );
}
