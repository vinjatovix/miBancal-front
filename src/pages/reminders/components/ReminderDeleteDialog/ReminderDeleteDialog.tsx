import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';

import './reminderDeleteDialog.css';

export interface ReminderDeleteDialogProps {
  readonly isOpen: boolean;
  readonly isSubmitting?: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
}

export default function ReminderDeleteDialog({
  isOpen,
  isSubmitting = false,
  onClose,
  onConfirm
}: ReminderDeleteDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      preventClose={isSubmitting}
      role="alertdialog"
      className="reminder-delete-dialog"
      title={t('reminder.delete.title')}
      footer={
        <div className="reminder-delete__actions">
          <Button variant="neutral" onClick={onClose} disabled={isSubmitting}>
            {t('reminder.delete.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
          >
            {t('reminder.delete.confirm')}
          </Button>
        </div>
      }
    >
      <p className="reminder-delete__warning">{t('reminder.delete.warning')}</p>
    </Modal>
  );
}
