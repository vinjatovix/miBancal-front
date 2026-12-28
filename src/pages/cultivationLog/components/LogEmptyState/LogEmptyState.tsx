import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';

import './logEmptyState.css';

const LOG_EMPTY_VARIANTS = {
  general: 'general',
  noBeds: 'noBeds',
  filtered: 'filtered',
  bed: 'bed'
} as const;

export type LogEmptyVariant =
  (typeof LOG_EMPTY_VARIANTS)[keyof typeof LOG_EMPTY_VARIANTS];

export interface LogEmptyStateProps {
  readonly variant: LogEmptyVariant;
  readonly onRecord?: () => void;
  readonly onClearFilters?: () => void;
}

const TITLE_KEYS = {
  [LOG_EMPTY_VARIANTS.general]: 'cultivationLog.empty.general',
  [LOG_EMPTY_VARIANTS.noBeds]: 'cultivationLog.empty.noBeds',
  [LOG_EMPTY_VARIANTS.filtered]: 'cultivationLog.empty.filtered',
  [LOG_EMPTY_VARIANTS.bed]: 'cultivationLog.empty.bed'
} as const;

function EmptyAction({
  variant,
  onRecord,
  onClearFilters
}: LogEmptyStateProps) {
  if (variant === LOG_EMPTY_VARIANTS.noBeds) {
    return (
      <Button to="/locations" variant="primary" icon="yard">
        {t('cultivationLog.empty.goToLocations')}
      </Button>
    );
  }
  if (variant === 'filtered' && onClearFilters) {
    return (
      <Button variant="secondary" icon="clear_all" onClick={onClearFilters}>
        {t('cultivationLog.filters.clear')}
      </Button>
    );
  }
  if (variant === 'general' && onRecord) {
    return (
      <Button variant="primary" icon="edit_note" onClick={onRecord}>
        {t('cultivationLog.empty.record')}
      </Button>
    );
  }
  if (variant === 'bed' && onRecord) {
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
    <div className={`log-empty log-empty--${props.variant}`}>
      <p className="log-empty__title">{t(TITLE_KEYS[props.variant])}</p>
      <EmptyAction {...props} />
    </div>
  );
}
