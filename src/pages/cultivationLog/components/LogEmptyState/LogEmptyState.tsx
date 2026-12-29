import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import JournalEmptyState from '../../../journal/components/JournalEmptyState/JournalEmptyState';

const LOG_EMPTY_VARIANTS = {
  general: 'general',
  noBeds: 'noBeds',
  filtered: 'filtered',
  bed: 'bed',
  gardenFilter: 'gardenFilter'
} as const;

export type LogEmptyVariant =
  (typeof LOG_EMPTY_VARIANTS)[keyof typeof LOG_EMPTY_VARIANTS];

export interface LogEmptyStateProps {
  readonly variant: LogEmptyVariant;
  readonly onRecord?: () => void;
  readonly onClearFilters?: () => void;
  readonly onSeeAllGardens?: () => void;
}

const TITLE_KEYS = {
  [LOG_EMPTY_VARIANTS.general]: 'cultivationLog.empty.general',
  [LOG_EMPTY_VARIANTS.noBeds]: 'cultivationLog.empty.noBeds',
  [LOG_EMPTY_VARIANTS.filtered]: 'cultivationLog.empty.filtered',
  [LOG_EMPTY_VARIANTS.bed]: 'cultivationLog.empty.bed',
  [LOG_EMPTY_VARIANTS.gardenFilter]: 'cultivationLog.empty.gardenFilter'
} as const;

function EmptyAction({
  variant,
  onRecord,
  onClearFilters,
  onSeeAllGardens
}: LogEmptyStateProps) {
  if (variant === LOG_EMPTY_VARIANTS.noBeds) {
    return (
      <Button to="/locations" variant="primary" icon="yard">
        {t('cultivationLog.empty.goToLocations')}
      </Button>
    );
  }
  if (variant === LOG_EMPTY_VARIANTS.gardenFilter && onSeeAllGardens) {
    return (
      <Button variant="secondary" onClick={onSeeAllGardens}>
        {t('cultivationLog.empty.seeAllGardens')}
      </Button>
    );
  }
  if (variant === LOG_EMPTY_VARIANTS.filtered && onClearFilters) {
    return (
      <Button variant="secondary" icon="clear_all" onClick={onClearFilters}>
        {t('cultivationLog.filters.clear')}
      </Button>
    );
  }
  if (variant === LOG_EMPTY_VARIANTS.general && onRecord) {
    return (
      <Button variant="primary" icon="edit_note" onClick={onRecord}>
        {t('cultivationLog.empty.record')}
      </Button>
    );
  }
  if (variant === LOG_EMPTY_VARIANTS.bed && onRecord) {
    return (
      <Button variant="primary" icon="edit_note" onClick={onRecord}>
        {t('cultivationLog.page.record')}
      </Button>
    );
  }
  return null;
}

export default function LogEmptyState(props: LogEmptyStateProps) {
  return (
    <JournalEmptyState title={t(TITLE_KEYS[props.variant])}>
      <EmptyAction {...props} />
    </JournalEmptyState>
  );
}
