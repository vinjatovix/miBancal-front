import { useId, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';

import './transplantDialog.css';

export interface TransplantPendingDialogProps {
  readonly placed: number;
  readonly pending: number;
  readonly origin: string | null;
  readonly onLeave: () => void;
  readonly onBring: () => void;
  readonly onKeepPlacing: () => void;
}

function leaveLabel(isSingle: boolean, origin: string | null): string {
  if (origin === null) {
    return isSingle
      ? t('transplant.pending.leave_one')
      : t('transplant.pending.leave');
  }
  return isSingle
    ? t('transplant.pending.leave_in_one', { bed: origin })
    : t('transplant.pending.leave_in', { bed: origin });
}

export default function TransplantPendingDialog({
  placed,
  pending,
  origin,
  onLeave,
  onBring,
  onKeepPlacing
}: TransplantPendingDialogProps): JSX.Element {
  const questionId = useId();
  const isSingle = pending === 1;
  return (
    <Modal
      isOpen
      onClose={onKeepPlacing}
      title={t('transplant.pending.title', {
        placed,
        total: placed + pending
      })}
      ariaDescribedBy={questionId}
      className="transplant-dialog"
      footer={
        <div className="transplant-dialog__footer">
          <Button variant="secondary" onClick={onKeepPlacing}>
            {t('transplant.pending.keep_placing')}
          </Button>
          <Button variant="secondary" onClick={onBring}>
            {isSingle
              ? t('transplant.pending.bring_one')
              : t('transplant.pending.bring')}
          </Button>
          <Button variant="primary" onClick={onLeave}>
            {leaveLabel(isSingle, origin)}
          </Button>
        </div>
      }
    >
      <p id={questionId} className="transplant-dialog__result">
        {isSingle
          ? t('transplant.pending.question_one')
          : t('transplant.pending.question', { count: pending })}
      </p>
    </Modal>
  );
}
