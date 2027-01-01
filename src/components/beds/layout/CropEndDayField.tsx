import type { JSX, Ref } from 'react';

import { t } from '../../../i18n/core/t';
import TextField from '../../../shared/components/TextField/TextField';
import { formatCivilDate } from '../../../shared/utils/formatCivilDate';
import type { EndDayLimits } from './cropRetirementPlan';

export interface EndDayControl {
  readonly value: string;
  readonly limits: EndDayLimits;
  readonly hasError: boolean;
  readonly inputRef: Ref<HTMLInputElement>;
  readonly onChange: (endedAt: string) => void;
}

interface CropEndDayFieldProps extends EndDayControl {
  readonly label: string;
}

export default function CropEndDayField({
  label,
  value,
  limits: { minEndDay, maxEndDay },
  hasError,
  inputRef,
  onChange
}: CropEndDayFieldProps): JSX.Element {
  const min = minEndDay ? formatCivilDate(minEndDay) : '';
  return (
    <TextField
      ref={inputRef}
      type="date"
      density="compact"
      label={label}
      min={minEndDay ?? undefined}
      max={maxEndDay}
      value={value}
      hint={t('bed.layout.retire_end_day_hint', { min })}
      error={
        hasError
          ? t('bed.layout.retire_end_day_out_of_range', { min })
          : undefined
      }
      onChange={onChange}
    />
  );
}
