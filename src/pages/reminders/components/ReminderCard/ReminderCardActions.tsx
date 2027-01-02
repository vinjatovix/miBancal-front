import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/reminderCompletion';
import Button, {
  type ButtonVariant
} from '../../../../shared/components/Button/Button';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import { reminderSubject } from '../../utils/reminderFormTexts';
import {
  availableReminderActions,
  type ReminderAction,
  type ReminderView
} from '../../utils/reminderView';

import './reminderActions.css';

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

const ACTION_BUTTONS: Readonly<
  Record<
    ReminderAction,
    {
      readonly variant: ButtonVariant;
      readonly icon: IconName;
      readonly textKey: I18nKey;
      readonly labelKey: I18nKey;
      readonly hintKey?: I18nKey;
    }
  >
> = {
  complete: {
    variant: 'primary',
    icon: 'check',
    textKey: 'reminder.actions.complete',
    labelKey: 'reminder.actions.completeLabel'
  },
  alreadyLogged: {
    variant: 'secondary',
    icon: 'menu_book',
    textKey: 'reminderCompletion.alreadyLogged',
    labelKey: 'reminderCompletion.alreadyLoggedLabel',
    hintKey: 'reminderCompletion.alreadyLoggedHint'
  },
  dismiss: {
    variant: 'secondary',
    icon: 'cancel',
    textKey: 'reminder.actions.dismiss',
    labelKey: 'reminder.actions.dismissLabel'
  },
  edit: {
    variant: 'secondary',
    icon: 'edit_note',
    textKey: 'reminder.actions.edit',
    labelKey: 'reminder.actions.editLabel'
  },
  correct: {
    variant: 'secondary',
    icon: 'edit_note',
    textKey: 'reminderCompletion.correct',
    labelKey: 'reminderCompletion.correctLabel',
    hintKey: 'reminderCompletion.correctHint'
  },
  reopen: {
    variant: 'secondary',
    icon: 'restart_alt',
    textKey: 'reminder.actions.reopen',
    labelKey: 'reminder.actions.reopenLabel',
    hintKey: 'reminder.card.reopenHint'
  },
  delete: {
    variant: 'secondary',
    icon: 'delete',
    textKey: 'reminder.actions.delete',
    labelKey: 'reminder.actions.deleteLabel'
  }
};

const ACTION_ORDER: readonly ReminderAction[] = [
  'complete',
  'alreadyLogged',
  'dismiss',
  'edit',
  'correct',
  'reopen',
  'delete'
];

export default function ReminderCardActions({
  view,
  today,
  isBusy = false,
  onAction
}: ReminderCardActionsProps) {
  const available = availableReminderActions(view);
  const subject = reminderSubject(view, today);
  return (
    <fieldset
      className="reminder-actions"
      aria-label={t('reminder.actions.group', subject)}
      aria-busy={isBusy || undefined}
    >
      {ACTION_ORDER.filter((action) => available.includes(action)).map(
        (action) => {
          const { variant, icon, textKey, labelKey, hintKey } =
            ACTION_BUTTONS[action];
          return (
            <Button
              key={action}
              variant={variant}
              size="sm"
              icon={icon}
              disabled={isBusy}
              title={hintKey && t(hintKey)}
              aria-label={t(labelKey, subject)}
              onClick={(event) => onAction(action, view, event.currentTarget)}
            >
              {t(textKey)}
            </Button>
          );
        }
      )}
    </fieldset>
  );
}
