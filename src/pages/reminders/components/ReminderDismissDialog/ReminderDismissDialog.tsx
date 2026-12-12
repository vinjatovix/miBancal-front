import { useId, useState, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';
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
  const [error, setError] = useState<string | null>(null);
  const formId = useId();
  const inputId = useId();
  const errorId = useId();

  const activeError = error ?? errorMessage ?? null;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateDismissReason(reason);
    if (!result.ok) {
      setError(t('reminder.dismiss.error'));
      return;
    }
    setError(null);
    onConfirm(result.reason);
  }

  function handleChange(value: string) {
    setReason(value);
    if (error !== null) {
      const result = validateDismissReason(value);
      if (result.ok) setError(null);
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
        <div className="reminder-dismiss__actions">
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
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate>
        <div className="reminder-dismiss__body">
          <div className="reminder-dismiss__field">
            <div className="reminder-dismiss__label-row">
              <label htmlFor={inputId} className="reminder-dismiss__label">
                {t('reminder.dismiss.reason')}
              </label>
              <span className="reminder-dismiss__counter" aria-hidden="true">
                {reason.length}/{DISMISS_REASON_MAX_LENGTH}
              </span>
            </div>
            <textarea
              id={inputId}
              value={reason}
              onChange={(event) => handleChange(event.target.value)}
              disabled={isSubmitting}
              className={`reminder-dismiss__textarea ${activeError ? 'reminder-dismiss__textarea--invalid' : ''}`}
              aria-invalid={activeError !== null || undefined}
              aria-describedby={activeError ? errorId : undefined}
            />
            {activeError && (
              <p id={errorId} className="reminder-dismiss__error" role="alert">
                {activeError}
              </p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
