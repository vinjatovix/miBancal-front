import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';

import './agendaEmptyState.css';

export type AgendaEmptyVariant = 'general' | 'noBeds' | 'filtered' | 'bed';

export interface AgendaEmptyStateProps {
  readonly variant: AgendaEmptyVariant;
  readonly onCreate?: () => void;
  readonly onClearFilters?: () => void;
}

function EmptyAction({
  variant,
  onCreate,
  onClearFilters
}: AgendaEmptyStateProps) {
  if (variant === 'noBeds') {
    return (
      <Button to="/locations" variant="primary" icon="yard">
        {t('reminder.empty.noBeds.action')}
      </Button>
    );
  }
  if (variant === 'filtered' && onClearFilters) {
    return (
      <Button variant="secondary" icon="clear_all" onClick={onClearFilters}>
        {t('reminder.filters.clear')}
      </Button>
    );
  }
  if ((variant === 'general' || variant === 'bed') && onCreate) {
    return (
      <Button variant="primary" icon="calendar_today" onClick={onCreate}>
        {t('reminder.page.create')}
      </Button>
    );
  }
  return null;
}

const TITLE_KEYS = {
  general: 'reminder.empty.general.title',
  noBeds: 'reminder.empty.noBeds.title',
  filtered: 'reminder.empty.filtered.title',
  bed: 'reminder.empty.bed.title'
} as const;

export default function AgendaEmptyState(props: AgendaEmptyStateProps) {
  return (
    <div className="agenda-empty">
      <p className="agenda-empty__title">{t(TITLE_KEYS[props.variant])}</p>
      {props.variant === 'general' && (
        <p className="agenda-empty__text">{t('reminder.empty.general.text')}</p>
      )}
      <EmptyAction {...props} />
    </div>
  );
}
