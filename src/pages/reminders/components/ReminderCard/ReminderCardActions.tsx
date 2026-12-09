import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { reminderSubject } from '../../utils/reminderFormTexts';
import {
  availableReminderActions,
  type ReminderAction,
  type ReminderView
} from '../../utils/reminderView';

export type ReminderActionHandler = (
  action: ReminderAction,
  view: ReminderView,
  opener: HTMLElement
) => void;

export interface ReminderCardActionsProps {
  readonly view: ReminderView;
  readonly today: string;
  readonly isBusy?: boolean;
  readonly onAction: ReminderActionHandler;
}

export default function ReminderCardActions({
  view,
  today,
  isBusy = false,
  onAction
}: ReminderCardActionsProps) {
  const actions = availableReminderActions(view);
  const subject = reminderSubject(view, today);
  return (
    <>
      <fieldset
        className="reminder-card__actions"
        aria-label={t('reminder.actions.group', subject)}
        aria-busy={isBusy || undefined}
      >
        {actions.includes('complete') && (
          <Button
            variant="primary"
            size="sm"
            icon="check"
            disabled={isBusy}
            aria-label={t('reminder.actions.completeLabel', subject)}
            onClick={(event) => onAction('complete', view, event.currentTarget)}
          >
            {t('reminder.actions.complete')}
          </Button>
        )}
        {actions.includes('dismiss') && (
          <Button
            variant="secondary"
            size="sm"
            icon="cancel"
            disabled={isBusy}
            aria-label={t('reminder.actions.dismissLabel', subject)}
            onClick={(event) => onAction('dismiss', view, event.currentTarget)}
          >
            {t('reminder.actions.dismiss')}
          </Button>
        )}
        {actions.includes('edit') && (
          <Button
            variant="secondary"
            size="sm"
            icon="edit_note"
            disabled={isBusy}
            aria-label={t('reminder.actions.editLabel', subject)}
            onClick={(event) => onAction('edit', view, event.currentTarget)}
          >
            {t('reminder.actions.edit')}
          </Button>
        )}
        {actions.includes('reopen') && (
          <Button
            variant="secondary"
            size="sm"
            icon="restart_alt"
            disabled={isBusy}
            aria-label={t('reminder.actions.reopenLabel', subject)}
            onClick={(event) => onAction('reopen', view, event.currentTarget)}
          >
            {t('reminder.actions.reopen')}
          </Button>
        )}
        {actions.includes('delete') && (
          <Button
            variant="danger"
            size="sm"
            icon="delete"
            disabled={isBusy}
            aria-label={t('reminder.actions.deleteLabel', subject)}
            onClick={(event) => onAction('delete', view, event.currentTarget)}
          >
            {t('reminder.actions.delete')}
          </Button>
        )}
      </fieldset>
      {actions.includes('reopen') && (
        <p className="reminder-card__hint">{t('reminder.card.reopenHint')}</p>
      )}
    </>
  );
}
