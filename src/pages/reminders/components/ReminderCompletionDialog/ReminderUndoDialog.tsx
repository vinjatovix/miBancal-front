import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/reminderCompletion';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';

export interface ReminderUndoDialogProps {
  readonly isSending: boolean;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}

export default function ReminderUndoDialog({
  isSending,
  onConfirm,
  onClose
}: ReminderUndoDialogProps) {
  return (
    <Modal
      isOpen
      onClose={onClose}
      preventClose={isSending}
      role="alertdialog"
      title={t('reminderCompletion.undoWarning.title')}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={isSending}>
            {t('reminderCompletion.undoWarning.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            disabled={isSending}
            aria-busy={isSending || undefined}
          >
            {t('reminderCompletion.undoWarning.confirm')}
          </Button>
        </>
      }
    >
      <p>{t('reminderCompletion.undoWarning.text')}</p>
    </Modal>
  );
}
