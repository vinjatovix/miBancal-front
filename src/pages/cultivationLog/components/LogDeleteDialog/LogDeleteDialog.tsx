import { t } from '../../../../i18n/core/t';
import { ConfirmModal } from '../../../../shared/components/Modal/ConfirmModal';
import {
  DELETE_SUMMARY_KEYS,
  logDeleteWarning,
  logEntrySentence
} from '../../utils/cultivationLogTexts';
import type { LogEntryView } from '../../utils/logEntryView';

import './logDeleteDialog.css';

export interface LogDeleteDialogProps {
  readonly view: LogEntryView;
  readonly today: string;
  readonly isDeleting: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export default function LogDeleteDialog({
  view,
  today,
  isDeleting,
  onConfirm,
  onCancel
}: LogDeleteDialogProps) {
  return (
    <ConfirmModal
      isOpen
      variant="danger"
      role="alertdialog"
      className="log-delete-dialog"
      title={t('cultivationLog.deletion.title')}
      prompt={logEntrySentence(view, today, DELETE_SUMMARY_KEYS)}
      warningText={logDeleteWarning(view.type)}
      confirmText={t('cultivationLog.deletion.confirm')}
      cancelText={t('cultivationLog.deletion.cancel')}
      loadingText={t('cultivationLog.deletion.deleting')}
      isLoading={isDeleting}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
