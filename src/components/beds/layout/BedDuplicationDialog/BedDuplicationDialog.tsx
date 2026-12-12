import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import Modal from '../../../../shared/components/Modal/Modal';
import type {
  DuplicationProgress,
  DuplicationRequest,
  DuplicationResult
} from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import BedDuplicationForm from './BedDuplicationForm';
import BedDuplicationSummary from './BedDuplicationSummary';

import './bedDuplicationDialog.css';

export type BedDuplicationDialogPhase = 'idle' | 'form' | 'running' | 'summary';

export interface BedDuplicationDialogProps {
  readonly phase: BedDuplicationDialogPhase;
  readonly isLoading: boolean;
  readonly bedName: string;
  readonly hasLiveCrops: boolean;
  readonly progress: DuplicationProgress | null;
  readonly result: DuplicationResult | null;
  readonly onConfirm: (request: DuplicationRequest) => void;
  readonly onClose: () => void;
}

export default function BedDuplicationDialog({
  phase,
  isLoading,
  bedName,
  hasLiveCrops,
  progress,
  result,
  onConfirm,
  onClose
}: BedDuplicationDialogProps): JSX.Element {
  const isRunning = phase === 'running';
  const title =
    phase === 'summary'
      ? t('bed.duplicate.summary_title')
      : t('bed.duplicate.title', { name: bedName });

  return (
    <Modal
      isOpen={phase !== 'idle'}
      onClose={onClose}
      title={title}
      icon="content_copy"
      preventClose={isRunning}
      maxWidth="28rem"
      className="bed-duplication-dialog"
    >
      {phase === 'form' && (
        <BedDuplicationForm
          isLoading={isLoading}
          hasLiveCrops={hasLiveCrops}
          onConfirm={onConfirm}
          onCancel={onClose}
        />
      )}
      {isRunning && progress && (
        <p role="status" aria-live="polite">
          {t('bed.duplicate.progress', {
            current: Math.max(progress.current, 1),
            total: progress.total
          })}
        </p>
      )}
      {phase === 'summary' && result && (
        <BedDuplicationSummary result={result} onClose={onClose} />
      )}
    </Modal>
  );
}
