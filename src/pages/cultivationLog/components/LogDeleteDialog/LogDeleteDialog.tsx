import { t } from '../../../../i18n/core/t';
import { ConfirmModal } from '../../../../shared/components/Modal/ConfirmModal';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import { formatCalendarDay } from '../../../../shared/utils/calendarDay';
import { LOG_TYPES } from '../../../../types/CultivationLog/cultivationLogValues';
import type { Reminder } from '../../../../types/Reminder/Reminder';
import {
  DELETION_CHECKS,
  type DeletionCheck
} from '../../hooks/useLogDeletion';
import { taskTypeKey } from '../../../journal/utils/taskTypes';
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
  readonly check: DeletionCheck;
  readonly isDeleting: boolean;
  readonly onConfirm: (reopensReminders: boolean) => void;
  readonly onCancel: () => void;
}

const NO_REMINDERS: readonly Reminder[] = [];

function reopenText(reopenable: readonly Reminder[], today: string): string {
  const [first] = reopenable;
  return reopenable.length === 1
    ? t('cultivationLog.deletion.reopenOne', {
        type: t(taskTypeKey(first.type)).toLocaleLowerCase('es'),
        date: formatCalendarDay(first.scheduledDate, today)
      })
    : t('cultivationLog.deletion.reopenMany', {
        count: String(reopenable.length)
      });
}

export default function LogDeleteDialog({
  view,
  today,
  check,
  isDeleting,
  onConfirm,
  onCancel
}: LogDeleteDialogProps) {
  const isChecking = check.status === DELETION_CHECKS.checking;
  const hasCheckFailed = check.status === DELETION_CHECKS.failed;
  const reopenable =
    check.status === DELETION_CHECKS.ready ? check.reopenable : NO_REMINDERS;
  const hasChoice = reopenable.length > 0;

  function confirmText(): string {
    if (hasChoice) return t('cultivationLog.deletion.confirmAndReopen');
    return hasCheckFailed
      ? t('cultivationLog.deletion.confirmOnly')
      : t('cultivationLog.deletion.confirm');
  }

  return (
    <ConfirmModal
      isOpen
      variant="danger"
      role="alertdialog"
      className="log-delete-dialog"
      title={t('cultivationLog.deletion.title')}
      prompt={logEntrySentence(view, today, DELETE_SUMMARY_KEYS)}
      warningText={logDeleteWarning(view)}
      confirmText={confirmText()}
      isConfirmDisabled={isChecking}
      cancelText={t('cultivationLog.deletion.cancel')}
      loadingText={t('cultivationLog.deletion.deleting')}
      isLoading={isDeleting}
      alternative={
        hasChoice
          ? {
              text: t('cultivationLog.deletion.confirmOnly'),
              onConfirm: () => onConfirm(false)
            }
          : undefined
      }
      onConfirm={() => onConfirm(hasChoice)}
      onCancel={onCancel}
    >
      {isChecking && !isDeleting && (
        <output>{t('cultivationLog.deletion.checking')}</output>
      )}
      {hasChoice && (
        <output className="log-delete-dialog__choice">
          {reopenText(reopenable, today)}{' '}
          {view.type === LOG_TYPES.harvest &&
            t('cultivationLog.deletion.otherSpeciesStay')}
        </output>
      )}
      {hasCheckFailed && (
        <LoadErrorNotice
          error={check.error}
          text={t('cultivationLog.deletion.checkFailed')}
          onRetry={check.retry}
        />
      )}
    </ConfirmModal>
  );
}
