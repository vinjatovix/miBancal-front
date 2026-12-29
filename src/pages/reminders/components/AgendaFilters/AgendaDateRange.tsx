import { useState } from 'react';

import { t } from '../../../../i18n/core/t';
import TextField from '../../../../shared/components/TextField/TextField';
import { validateDateRange } from '../../utils/agendaFilters';

export interface DateRangeValue {
  readonly from?: string;
  readonly to?: string;
}

export interface AgendaDateRangeProps {
  readonly from?: string;
  readonly to?: string;
  readonly onChange: (range: DateRangeValue) => void;
}

interface DraftRange {
  readonly from: string;
  readonly to: string;
}

function toDraft(from?: string, to?: string): DraftRange {
  return { from: from ?? '', to: to ?? '' };
}

function toRange(draft: DraftRange): DateRangeValue {
  return { from: draft.from || undefined, to: draft.to || undefined };
}

export default function AgendaDateRange({
  from,
  to,
  onChange
}: AgendaDateRangeProps) {
  const [synced, setSynced] = useState(() => toDraft(from, to));
  const [draft, setDraft] = useState(synced);
  const incoming = toDraft(from, to);
  if (incoming.from !== synced.from || incoming.to !== synced.to) {
    setSynced(incoming);
    setDraft(incoming);
  }

  const range = toRange(draft);
  const isInvalid = !validateDateRange(range.from, range.to).ok;

  function update(next: DraftRange) {
    setDraft(next);
    const nextRange = toRange(next);
    if (validateDateRange(nextRange.from, nextRange.to).ok) onChange(nextRange);
  }

  return (
    <fieldset
      className="journal-filters__group journal-filters__dates"
      aria-label={t('reminder.filters.dates')}
    >
      <TextField
        density="compact"
        type="date"
        label={t('reminder.filters.from')}
        value={draft.from}
        error={isInvalid ? t('reminder.filters.rangeError') : undefined}
        onChange={(nextFrom) => update({ ...draft, from: nextFrom })}
      />
      <TextField
        density="compact"
        type="date"
        label={t('reminder.filters.to')}
        value={draft.to}
        onChange={(nextTo) => update({ ...draft, to: nextTo })}
      />
    </fieldset>
  );
}
