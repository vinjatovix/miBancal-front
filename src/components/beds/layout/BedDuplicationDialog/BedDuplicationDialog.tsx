import type { JSX } from 'react';

import type { DuplicationRequest } from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import BedDuplicationForm from './BedDuplicationForm';

export type BedDuplicationDialogPhase = 'idle' | 'form' | 'running';

export interface BedDuplicationDialogProps {
  readonly phase: BedDuplicationDialogPhase;
  readonly bedName: string;
  readonly hasLiveCrops: boolean;
  readonly errorMessage: string | null;
  readonly onConfirm: (request: DuplicationRequest) => void;
  readonly onClose: () => void;
}

export default function BedDuplicationDialog({
  phase,
  bedName,
  hasLiveCrops,
  errorMessage,
  onConfirm,
  onClose
}: BedDuplicationDialogProps): JSX.Element | null {
  if (phase === 'idle') return null;

  return (
    <BedDuplicationForm
      bedName={bedName}
      isRunning={phase === 'running'}
      hasLiveCrops={hasLiveCrops}
      errorMessage={errorMessage}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
