import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import { ClearFiltersButton } from '../../../../shared/components/ClearFiltersButton';
import Select from '../../../../shared/components/Select/Select';
import {
  REMINDER_STATUSES,
  REMINDER_TYPES,
  isReminderStatus,
  isReminderType
} from '../../../../types/Reminder/reminderValues';
import type {
  AgendaPanelFilters,
  AgendaStatusFilter
} from '../../utils/agendaFilters';
import { reminderTypeKey } from '../../utils/reminderTexts';
import AgendaDateRange from './AgendaDateRange';

import './agendaFilters.css';

export interface AgendaFiltersProps {
  readonly filters: AgendaPanelFilters;
  readonly activeFilterCount: number;
  readonly onChange: (filters: AgendaPanelFilters) => void;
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
  activeFilterCount,
  onChange,
  onClear
}: AgendaFiltersProps) {
  const statusId = useId();
  const typeId = useId();

  return (
    <section
      className="agenda-filters"
      aria-label={t('reminder.filters.region')}
    >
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
    </section>
  );
}
