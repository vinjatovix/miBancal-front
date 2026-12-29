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
  return (
    <>
      {key && view.resolvedAt && (
        <p>{t(key, { date: formatResolvedAt(view.resolvedAt) })}</p>
      )}
      {view.closer && (
        <p>
          {t(
            view.status === 'completed'
              ? 'reminder.card.author.completed'
              : 'reminder.card.author.dismissed',
            { name: view.closer }
          )}
        </p>
      )}
    </>
  );
}
