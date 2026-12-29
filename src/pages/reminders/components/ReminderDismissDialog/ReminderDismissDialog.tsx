import { useId, useState, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';
import TextArea from '../../../../shared/components/TextArea/TextArea';
import {
  DISMISS_REASON_MAX_LENGTH,
  validateDismissReason
} from '../../utils/reminderForm';

import './reminderDismissDialog.css';

export interface ReminderDismissDialogProps {
  readonly isOpen: boolean;
  readonly isSubmitting?: boolean;
  readonly errorMessage?: string;
  readonly onClose: () => void;
  readonly onConfirm: (reason: string | undefined) => void;
}

export default function ReminderDismissDialog({
  isOpen,
  isSubmitting = false,
  errorMessage,
  onClose,
  onConfirm
}: ReminderDismissDialogProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const formId = useId();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateDismissReason(reason);
    if (!result.ok) {
      setError(t('reminder.dismiss.error'));
      return;
    }
    setError(undefined);
    onConfirm(result.reason);
  }

  function handleChange(value: string) {
    setReason(value);
    if (error !== undefined) {
      const result = validateDismissReason(value);
      if (result.ok) setError(undefined);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      preventClose={isSubmitting}
      className="reminder-dismiss-dialog"
      title={t('reminder.dismiss.title')}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={isSubmitting}>
            {t('reminder.dismiss.cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="danger"
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
          >
            {t('reminder.dismiss.confirm')}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate>
        <TextArea
          density="compact"
          label={t('reminder.dismiss.reason')}
          labelAside={
            <span className="reminder-dismiss__counter" aria-hidden="true">
              {reason.length}/{DISMISS_REASON_MAX_LENGTH}
            </span>
          }
          value={reason}
          error={error ?? errorMessage}
          disabled={isSubmitting}
          onChange={handleChange}
        />
      </form>
    </Modal>
  );
}
