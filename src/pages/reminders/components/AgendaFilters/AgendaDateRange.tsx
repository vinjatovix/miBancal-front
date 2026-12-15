import { useId, useState } from 'react';

import { t } from '../../../../i18n/core/t';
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
  const fromId = useId();
  const toId = useId();
  const errorId = useId();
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
      className="agenda-filters__group agenda-filters__dates"
      aria-label={t('reminder.filters.dates')}
    >
      <div className="agenda-filters__field">
        <label htmlFor={fromId} className="agenda-filters__label">
          {t('reminder.filters.from')}
        </label>
        <input
          id={fromId}
          type="date"
          className="agenda-filters__date"
          value={draft.from}
          aria-invalid={isInvalid || undefined}
          aria-describedby={isInvalid ? errorId : undefined}
          onChange={(event) => update({ ...draft, from: event.target.value })}
        />
        {isInvalid && (
          <p id={errorId} role="alert" className="agenda-filters__error">
            {t('reminder.filters.rangeError')}
          </p>
        )}
      </div>
      <div className="agenda-filters__field">
        <label htmlFor={toId} className="agenda-filters__label">
          {t('reminder.filters.to')}
        </label>
        <input
          id={toId}
          type="date"
          className="agenda-filters__date"
          value={draft.to}
          onChange={(event) => update({ ...draft, to: event.target.value })}
        />
      </div>
    </fieldset>
  );
}
