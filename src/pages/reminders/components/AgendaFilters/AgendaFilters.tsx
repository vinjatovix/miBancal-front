import { t } from '../../../../i18n/core/t';
import { ClearFiltersButton } from '../../../../shared/components/ClearFiltersButton';
import SelectField from '../../../../shared/components/SelectField/SelectField';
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
import JournalDateRange from '../../../journal/components/JournalDateRange/JournalDateRange';

import '../../../journal/styles/journalFilters.css';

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
  return (
    <section
      className="journal-filters"
      aria-label={t('reminder.filters.region')}
    >
      <fieldset
        className="journal-filters__group"
        aria-label={t('reminder.filters.status')}
      >
        <SelectField
          density="compact"
          label={t('reminder.filters.status')}
          value={filters.status}
          options={STATUS_OPTIONS.map((status) => ({
            value: status,
            label: t(`reminder.filters.statusOptions.${status}`)
          }))}
          onChange={(value) =>
            onChange({ ...filters, status: toStatus(value) })
          }
        />
      </fieldset>
      <fieldset
        className="journal-filters__group"
        aria-label={t('reminder.filters.typeGroup')}
      >
        <SelectField
          density="compact"
          label={t('reminder.filters.type')}
          value={filters.type ?? ''}
          placeholder={t('reminder.filters.all')}
          options={REMINDER_TYPES.map((type) => ({
            value: type,
            label: t(reminderTypeKey(type))
          }))}
          onChange={(value) =>
            onChange({
              ...filters,
              type: isReminderType(value) ? value : undefined
            })
          }
        />
      </fieldset>
      <JournalDateRange
        from={filters.from}
        to={filters.to}
        onChange={(range) => onChange({ ...filters, ...range })}
      />
      {activeFilterCount > 0 && (
        <ClearFiltersButton
          className="journal-filters__clear"
          label={t('reminder.filters.clear')}
          onClear={onClear}
        />
      )}
    </section>
  );
}
