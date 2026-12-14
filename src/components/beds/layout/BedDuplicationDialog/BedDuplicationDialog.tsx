import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import Modal from '../../../../shared/components/Modal/Modal';
import type { DuplicationRequest } from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import BedDuplicationForm from './BedDuplicationForm';

import './bedDuplicationDialog.css';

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
}: BedDuplicationDialogProps): JSX.Element {
  const isRunning = phase === 'running';

  return (
    <Modal
      isOpen={phase !== 'idle'}
      onClose={onClose}
      title={t('bed.duplicate.title', { name: bedName })}
      icon="content_copy"
      preventClose={isRunning}
      maxWidth="28rem"
      className="bed-duplication-dialog"
    >
      {phase !== 'idle' && (
        <BedDuplicationForm
          isRunning={isRunning}
          hasLiveCrops={hasLiveCrops}
          errorMessage={errorMessage}
          onConfirm={onConfirm}
          onCancel={onClose}
        />
      )}
    </Modal>
  );
}
