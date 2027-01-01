import { useId, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/transplant';
import { formatCivilDate } from '../../../../shared/utils/formatCivilDate';
import type { TransplantDayError } from '../../../../pages/locations/LocationLayoutPage/hooks/transplantPlacementState';

const DAY_ERROR_KEYS: Record<TransplantDayError, I18nKey> = {
  required: 'transplant.day.error_required',
  beforeEntry: 'transplant.day.error_before_entry',
  afterToday: 'transplant.day.error_after_today',
  server: 'transplant.day.error_server'
};

function dayHint(minDay: string | null, cropCount: number): string {
  if (minDay === null) return t('transplant.day.hint_today');
  const day = formatCivilDate(minDay);
  return cropCount === 1
    ? t('transplant.day.hint_range_one', { day })
    : t('transplant.day.hint_range_many', { day });
}

export interface TransplantDayFieldProps {
  readonly cropCount: number;
  readonly day: string;
  readonly minDay: string | null;
  readonly maxDay: string;
  readonly error: TransplantDayError | null;
  readonly onChange: (day: string) => void;
}

export default function TransplantDayField({
  cropCount,
  day,
  minDay,
  maxDay,
  error,
  onChange
}: TransplantDayFieldProps): JSX.Element {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const min = minDay ? formatCivilDate(minDay) : '';
  return (
    <div className="transplant-dialog__field">
      <div className="transplant-dialog__row">
        <label htmlFor={inputId} className="transplant-dialog__label">
          {t('transplant.day.label')}
        </label>
        <input
          id={inputId}
          className="transplant-dialog__date"
          type="date"
          min={minDay ?? undefined}
          max={maxDay}
          value={day}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <p id={hintId} className={error ? 'transplant-dialog__hint' : 'sr-only'}>
        {dayHint(minDay, cropCount)}
      </p>
      {error && (
        <p id={errorId} role="alert" className="transplant-dialog__error">
          {t(DAY_ERROR_KEYS[error], { day: min })}
        </p>
      )}
    </div>
  );
}
