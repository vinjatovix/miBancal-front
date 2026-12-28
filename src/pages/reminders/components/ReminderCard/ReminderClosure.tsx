import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import Icon from '../../../../shared/components/Icon/Icon';
import { formatResolvedAt } from '../../utils/reminderTexts';
import type { ReminderView } from '../../utils/reminderView';

export interface ReminderClosureProps {
  readonly view: ReminderView;
}

function closingKey(view: ReminderView): I18nKey | undefined {
  if (view.status === 'completed') return 'reminder.card.completedOn';
  if (view.status === 'dismissed') return 'reminder.card.dismissedOn';
  return undefined;
}

export default function ReminderClosure({ view }: ReminderClosureProps) {
  const key = closingKey(view);
  if (!key && !view.dismissedReason && !view.closer) return null;
  return (
    <div className="reminder-card__closure">
      {key && view.resolvedAt && (
        <p className="reminder-card__line">
          {t(key, { date: formatResolvedAt(view.resolvedAt) })}
        </p>
      )}
      {view.closer && (
        <p className="reminder-card__line reminder-card__author">
          <Icon name="person" decorative className="reminder-card__line-icon" />
          <span>
            {t(
              view.status === 'completed'
                ? 'reminder.card.author.completed'
                : 'reminder.card.author.dismissed',
              { name: view.closer }
            )}
          </span>
        </p>
      )}
      {view.dismissedReason && (
        <p className="reminder-card__line reminder-card__reason">
          {t('reminder.card.reason', { reason: view.dismissedReason })}
        </p>
      )}
    </div>
  );
}
