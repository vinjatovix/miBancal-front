import { useId, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import { ClearFiltersButton } from '../../../../shared/components/ClearFiltersButton';
import Icon from '../../../../shared/components/Icon/Icon';
import Select from '../../../../shared/components/Select/Select';
import {
  REMINDER_STATUSES,
  REMINDER_TYPES,
  isReminderStatus,
  isReminderType
} from '../../../../types/Reminder/reminderValues';
import type {
  AgendaFilters as AgendaFilterValues,
  AgendaStatusFilter
} from '../../utils/agendaFilters';
import type { BedOption } from '../../../../shared/utils/gardenLookup';
import { bedOptionLabel, reminderTypeKey } from '../../utils/reminderTexts';
import AgendaDateRange from './AgendaDateRange';

import './agendaFilters.css';

export interface AgendaFiltersProps {
  readonly filters: AgendaFilterValues;
  readonly beds: readonly BedOption[];
  readonly activeFilterCount: number;
  readonly onChange: (filters: AgendaFilterValues) => void;
  readonly onClear: () => void;
}

const STATUS_OPTIONS: readonly AgendaStatusFilter[] = [
  ...REMINDER_STATUSES,
  'all'
];

function toStatus(value: string): AgendaStatusFilter {
  return isReminderStatus(value) ? value : 'all';
}

export default function AgendaFilters({
  filters,
  beds,
  activeFilterCount,
  onChange,
  onClear
}: AgendaFiltersProps) {
  const titleId = useId();
  const panelId = useId();
  const statusId = useId();
  const typeId = useId();
  const bedId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const panelClass = isExpanded
    ? 'agenda-filters__panel'
    : 'agenda-filters__panel agenda-filters__panel--collapsed';

  return (
    <section className="agenda-filters" aria-labelledby={titleId}>
      <h2 id={titleId} className="agenda-filters__title">
        {t('reminder.filters.title')}
      </h2>
      <button
        type="button"
        className="agenda-filters__toggle"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => setIsExpanded((current) => !current)}
      >
        <Icon name="clear_all" decorative />
        {activeFilterCount > 0
          ? t('reminder.filters.toggle', { count: activeFilterCount })
          : t('reminder.filters.title')}
      </button>
      <div id={panelId} className={panelClass}>
        <fieldset
          className="agenda-filters__group"
          aria-label={t('reminder.filters.status')}
        >
          <label htmlFor={statusId} className="agenda-filters__label">
            {t('reminder.filters.status')}
          </label>
          <Select
            id={statusId}
            value={filters.status}
            options={STATUS_OPTIONS.map((status) => ({
              value: status,
              label: t(`reminder.filters.statusOptions.${status}`)
            }))}
            onChange={(event) =>
              onChange({ ...filters, status: toStatus(event.target.value) })
            }
          />
        </fieldset>
        <fieldset
          className="agenda-filters__group"
          aria-label={t('reminder.filters.typeGroup')}
        >
          <label htmlFor={typeId} className="agenda-filters__label">
            {t('reminder.filters.type')}
          </label>
          <Select
            id={typeId}
            value={filters.type ?? ''}
            placeholder={t('reminder.filters.all')}
            options={REMINDER_TYPES.map((type) => ({
              value: type,
              label: t(reminderTypeKey(type))
            }))}
            onChange={(event) => {
              const { value } = event.target;
              onChange({
                ...filters,
                type: isReminderType(value) ? value : undefined
              });
            }}
          />
        </fieldset>
        <fieldset
          className="agenda-filters__group"
          aria-label={t('reminder.filters.bed')}
        >
          <label htmlFor={bedId} className="agenda-filters__label">
            {t('reminder.filters.bed')}
          </label>
          <Select
            id={bedId}
            value={filters.bedId ?? ''}
            placeholder={t('reminder.filters.all')}
            options={beds.map((bed) => ({
              value: bed.id,
              label: bedOptionLabel(bed)
            }))}
            onChange={(event) =>
              onChange({ ...filters, bedId: event.target.value || undefined })
            }
          />
        </fieldset>
        <AgendaDateRange
          from={filters.from}
          to={filters.to}
          onChange={(range) => onChange({ ...filters, ...range })}
        />
        {activeFilterCount > 0 && (
          <ClearFiltersButton
            className="agenda-filters__clear"
            label={t('reminder.filters.clear')}
            onClear={onClear}
          />
        )}
      </div>
    </section>
  );
}
