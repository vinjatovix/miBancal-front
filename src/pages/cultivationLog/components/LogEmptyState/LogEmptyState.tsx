import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';

import './logEmptyState.css';

export type LogEmptyVariant = 'general' | 'noBeds' | 'filtered' | 'bed';

export interface LogEmptyStateProps {
  readonly variant: LogEmptyVariant;
  readonly onRecord?: () => void;
  readonly onClearFilters?: () => void;
}

const TITLE_KEYS = {
  general: 'cultivationLog.empty.general',
  noBeds: 'cultivationLog.empty.noBeds',
  filtered: 'cultivationLog.empty.filtered',
  bed: 'cultivationLog.empty.bed'
} as const;

function EmptyAction({
  variant,
  onRecord,
  onClearFilters
}: LogEmptyStateProps) {
  if (variant === 'noBeds') {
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
