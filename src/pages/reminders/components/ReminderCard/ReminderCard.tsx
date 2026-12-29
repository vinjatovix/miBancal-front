import { t } from '../../../../i18n/core/t';
import Badge, {
  type BadgeVariant
} from '../../../../shared/components/Badge/Badge';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import { formatCalendarDayLong } from '../../../../shared/utils/calendarDay';
import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';
import type { ReminderStatus } from '../../../../types/Reminder/Reminder';
import JournalCard from '../../../journal/components/JournalCard/JournalCard';
import { CardNotes } from '../../../journal/components/JournalCard/JournalCardParts';
import { TASK_ICONS } from '../../../journal/utils/taskIcons';
import type { AgendaItem } from '../../utils/agendaGroups';
import { reminderCardId } from '../../utils/reminderFocus';
import type {
  BedOption,
  CropOption
} from '../../../../shared/utils/gardenLookup';
import { reminderPlaceTexts } from '../../utils/reminderPlace';
import { reminderStatusKey, reminderTypeKey } from '../../utils/reminderTexts';
import { type Known } from '../../utils/reminderView';
import ReminderCardActions, {
  type ReminderActionHandler
} from './ReminderCardActions';
import ReminderClosure from './ReminderClosure';
import ReminderSystemNotes from './ReminderSystemNotes';

export interface ReminderCardProps {
  readonly item: AgendaItem;
  readonly today: string;
  readonly bed?: BedOption;
  readonly crops?: readonly CropOption[];
  readonly anomaly?: AnomalySummary;
  readonly isBusy?: boolean;
  readonly areSharedNamesLoading?: boolean;
  readonly onAction?: ReminderActionHandler;
}

interface StatusBadge {
  readonly icon: IconName;
  readonly variant: BadgeVariant;
}

const STATUS_BADGES: Record<
  Exclude<Known<ReminderStatus>, 'pending'>,
  StatusBadge
> = {
  completed: { icon: 'check_circle', variant: 'success' },
  dismissed: { icon: 'close', variant: 'default' },
  unknown: { icon: 'info', variant: 'default' }
};

function ReminderBadges({
  item: { view, isOverdue }
}: {
  readonly item: AgendaItem;
}) {
  return (
    <>
      {isOverdue && (
        <Badge size="sm" variant="warning" icon="warning">
          {t('reminder.card.overdue')}
        </Badge>
      )}
      {view.isSystemMade && (
        <Badge size="sm" variant="info" icon="auto_awesome">
          {t('reminder.system.badge')}
        </Badge>
      )}
      {view.status !== 'pending' && (
        <Badge size="sm" {...STATUS_BADGES[view.status]}>
          {t(reminderStatusKey(view.status))}
        </Badge>
      )}
    </>
  );
}

export default function ReminderCard({
  item,
  today,
  bed,
  crops,
  anomaly,
  isBusy,
  areSharedNamesLoading,
  onAction
}: ReminderCardProps) {
  const { view, isOverdue } = item;
  const isInOverdueGroup =
    !isOverdue && view.status === 'pending' && view.scheduledDate < today;
  const place = reminderPlaceTexts({
    view,
    bed,
    crops,
    areSharedNamesLoading,
    today
  });

  return (
    <JournalCard
      id={reminderCardId(view.id)}
      icon={TASK_ICONS[view.type]}
      title={t(reminderTypeKey(view.type))}
      subject={place.crops}
      aside={<ReminderBadges item={item} />}
      place={
        <>
          <p>{place.bed}</p>
          {isInOverdueGroup && (
            <p>{formatCalendarDayLong(view.scheduledDate, today)}</p>
          )}
        </>
      }
      meta={
        <>
          {view.sharingBadge && <p>{view.sharingBadge}</p>}
          {view.creator && view.creator !== view.closer && (
            <p>{t('reminder.card.author.created', { name: view.creator })}</p>
          )}
          <ReminderClosure view={view} />
        </>
      }
      actions={
        onAction && (
          <ReminderCardActions
            view={view}
            today={today}
            isBusy={isBusy}
            onAction={onAction}
          />
        )
      }
    >
      {view.dismissedReason && (
        <p>{t('reminder.card.reason', { reason: view.dismissedReason })}</p>
      )}
      <ReminderSystemNotes view={view} today={today} anomaly={anomaly} />
      <CardNotes text={view.notes} />
    </JournalCard>
  );
}
