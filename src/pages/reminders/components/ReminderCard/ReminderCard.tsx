import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Icon from '../../../../shared/components/Icon/Icon';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import { formatCalendarDayLong } from '../../../../shared/utils/calendarDay';
import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';
import type { ReminderStatus } from '../../../../types/Reminder/Reminder';
import type { AgendaItem } from '../../utils/agendaGroups';
import { reminderCardId } from '../../utils/reminderFocus';
import type {
  BedOption,
  CropOption
} from '../../../../shared/utils/gardenLookup';
import { reminderStatusKey, reminderTypeKey } from '../../utils/reminderTexts';
import { reminderAuthors } from '../../utils/reminderAuthors';
import { authorLine } from '../../utils/reminderTexts';
import type { Known } from '../../utils/reminderView';
import ReminderCardActions, {
  type ReminderActionHandler
} from './ReminderCardActions';
import ReminderClosure from './ReminderClosure';
import ReminderPlace from './ReminderPlace';
import ReminderSystemNotes from './ReminderSystemNotes';

import './reminderCard.css';

export interface ReminderCardProps {
  readonly item: AgendaItem;
  readonly today: string;
  readonly bed?: BedOption;
  readonly crops?: readonly CropOption[];
  readonly anomaly?: AnomalySummary;
  readonly isBusy?: boolean;
  readonly currentUserId?: string;
  readonly onAction?: ReminderActionHandler;
}

const STATUS_ICONS: Record<Known<ReminderStatus>, IconName> = {
  pending: 'pending_actions',
  completed: 'check_circle',
  dismissed: 'close',
  unknown: 'info'
};

export default function ReminderCard({
  item,
  today,
  bed,
  crops,
  anomaly,
  isBusy,
  currentUserId,
  onAction
}: ReminderCardProps) {
  const titleId = useId();
  const { view, isOverdue } = item;
  const authors = reminderAuthors(view.source, currentUserId);
  const authorsText = authorLine(authors);

  return (
    <article
      id={reminderCardId(view.id)}
      className="reminder-card"
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <header className="reminder-card__header">
        <h4 id={titleId} className="reminder-card__title">
          {t(reminderTypeKey(view.type))}
        </h4>
        <div className="reminder-card__badges">
          {view.sharingBadge && (
            <span className="reminder-card__badge reminder-card__badge--sharing">
              {view.sharingBadge}
            </span>
          )}
          {isOverdue && (
            <span className="reminder-card__badge reminder-card__badge--overdue">
              <Icon name="warning" decorative />
              {t('reminder.card.overdue')}
            </span>
          )}
          {view.isSystemMade && (
            <span className="reminder-card__badge reminder-card__badge--system">
              <Icon name="auto_awesome" decorative />
              {t('reminder.system.badge')}
            </span>
          )}
          <span
            className={`reminder-card__badge reminder-card__badge--${view.status}`}
          >
            <Icon name={STATUS_ICONS[view.status]} decorative />
            {t(reminderStatusKey(view.status))}
          </span>
        </div>
      </header>
      <p className="reminder-card__line reminder-card__day">
        <Icon
          name="calendar_today"
          decorative
          className="reminder-card__line-icon"
        />
        <span>{formatCalendarDayLong(view.scheduledDate, today)}</span>
      </p>
      <ReminderPlace view={view} bed={bed} crops={crops} today={today} />
      {authorsText && (
        <p className="reminder-card__line reminder-card__author">
          <Icon name="person" decorative className="reminder-card__line-icon" />
          <span>{authorsText}</span>
        </p>
      )}
      {view.notes && <p className="reminder-card__notes">{view.notes}</p>}
      <ReminderSystemNotes view={view} today={today} anomaly={anomaly} />
      <ReminderClosure view={view} />
      {onAction && (
        <ReminderCardActions
          view={view}
          today={today}
          isBusy={isBusy}
          onAction={onAction}
        />
      )}
    </article>
  );
}
