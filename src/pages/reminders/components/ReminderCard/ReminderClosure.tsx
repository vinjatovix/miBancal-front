import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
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
  if (!key && !view.dismissedReason) return null;
  return (
    <div className="reminder-card__closure">
      {key && view.resolvedAt && (
        <p className="reminder-card__line">
          {t(key, { date: formatResolvedAt(view.resolvedAt) })}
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
