import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import JournalEmptyState from '../../../journal/components/JournalEmptyState/JournalEmptyState';

const AGENDA_EMPTY_VARIANTS = {
  general: 'general',
  noBeds: 'noBeds',
  filtered: 'filtered',
  bed: 'bed',
  gardenFilter: 'gardenFilter'
} as const;

export type AgendaEmptyVariant =
  (typeof AGENDA_EMPTY_VARIANTS)[keyof typeof AGENDA_EMPTY_VARIANTS];

export interface AgendaEmptyStateProps {
  readonly variant: AgendaEmptyVariant;
  readonly onCreate?: () => void;
  readonly onClearFilters?: () => void;
  readonly onSeeAllGardens?: () => void;
}

function EmptyAction({
  variant,
  onCreate,
  onClearFilters,
  onSeeAllGardens
}: AgendaEmptyStateProps) {
  if (variant === AGENDA_EMPTY_VARIANTS.noBeds) {
    return (
      <Button to="/locations" variant="primary" icon="yard">
        {t('reminder.empty.noBeds.action')}
      </Button>
    );
  }
  if (variant === AGENDA_EMPTY_VARIANTS.gardenFilter && onSeeAllGardens) {
    return (
      <Button variant="secondary" onClick={onSeeAllGardens}>
        {t('reminder.empty.gardenFilter.seeAll')}
      </Button>
    );
  }
  if (variant === AGENDA_EMPTY_VARIANTS.filtered && onClearFilters) {
    return (
      <Button variant="secondary" icon="clear_all" onClick={onClearFilters}>
        {t('reminder.filters.clear')}
      </Button>
    );
  }
  if (
    (variant === AGENDA_EMPTY_VARIANTS.general ||
      variant === AGENDA_EMPTY_VARIANTS.bed) &&
    onCreate
  ) {
    return (
      <Button variant="primary" icon="calendar_today" onClick={onCreate}>
        {t('reminder.page.create')}
      </Button>
    );
  }
  return null;
}

const TITLE_KEYS = {
  [AGENDA_EMPTY_VARIANTS.general]: 'reminder.empty.general.title',
  [AGENDA_EMPTY_VARIANTS.noBeds]: 'reminder.empty.noBeds.title',
  [AGENDA_EMPTY_VARIANTS.filtered]: 'reminder.empty.filtered.title',
  [AGENDA_EMPTY_VARIANTS.bed]: 'reminder.empty.bed.title',
  [AGENDA_EMPTY_VARIANTS.gardenFilter]: 'reminder.empty.gardenFilter.title'
} as const;

export default function AgendaEmptyState(props: AgendaEmptyStateProps) {
  return (
    <JournalEmptyState
      title={t(TITLE_KEYS[props.variant])}
      text={
        props.variant === 'general'
          ? t('reminder.empty.general.text')
          : undefined
      }
    >
      <EmptyAction {...props} />
    </JournalEmptyState>
  );
}
