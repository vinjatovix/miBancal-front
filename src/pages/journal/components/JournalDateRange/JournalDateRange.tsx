import { useState } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import TextField from '../../../../shared/components/TextField/TextField';
import { useLocalToday } from '../../../../shared/hooks/useLocalToday';
import { shiftCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import { validateDateRange, type DateRangeValue } from '../../utils/dateRange';

export interface JournalDateRangeProps {
  readonly from?: string;
  readonly to?: string;
  readonly today?: string;
  readonly ariaLabel?: string;
  readonly hasShortcut?: boolean;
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

export default function JournalDateRange({
  from,
  to,
  today: providedToday,
  ariaLabel,
  hasShortcut = false,
  onChange
}: JournalDateRangeProps) {
  const localToday = useLocalToday();
  const today = providedToday ?? localToday;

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

  function handleLastSevenDays() {
    const nextRange: DraftRange = {
      from: shiftCalendarDate(today, -6),
      to: today
    };
    update(nextRange);
  }

  return (
    <fieldset
      className="journal-filters__group journal-filters__dates"
      aria-label={ariaLabel ?? t('journal.filters.dates')}
    >
      <TextField
        density="compact"
        type="date"
        label={t('journal.filters.from')}
        value={draft.from}
        error={isInvalid ? t('journal.filters.rangeError') : undefined}
        onChange={(nextFrom) => update({ ...draft, from: nextFrom })}
      />
      <TextField
        density="compact"
        type="date"
        label={t('journal.filters.to')}
        value={draft.to}
        onChange={(nextTo) => update({ ...draft, to: nextTo })}
      />
      {hasShortcut && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="journal-filters__shortcut"
          onClick={handleLastSevenDays}
        >
          {t('journal.filters.lastSevenDays')}
        </Button>
      )}
    </fieldset>
  );
}
