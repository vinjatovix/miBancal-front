import type { JSX, ReactNode, Ref } from 'react';

import TextField from '../../../../shared/components/TextField/TextField';
import {
  formatCalendarDay,
  isCalendarDate
} from '../../../../shared/utils/calendarDay';

interface CropDayFieldProps {
  readonly label: string;
  readonly day: string;
  readonly today: string;
  readonly plannedNotice: (day: string) => string;
  readonly hint?: string;
  readonly error?: string;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly footer?: ReactNode;
  readonly inputRef?: Ref<HTMLInputElement>;
  readonly onChange: (day: string) => void;
}

export default function CropDayField({
  label,
  day,
  today,
  plannedNotice,
  hint,
  error,
  disabled,
  readOnly,
  footer,
  inputRef,
  onChange
}: CropDayFieldProps): JSX.Element {
  const isPlanned = isCalendarDate(day) && day > today;
  const lockReason = disabled || readOnly ? hint : undefined;
  const notice = isPlanned
    ? plannedNotice(formatCalendarDay(day, today))
    : hint;
  return (
    <TextField
      ref={inputRef}
      label={label}
      type="date"
      value={day}
      onChange={onChange}
      hint={lockReason ?? notice}
      error={error}
      disabled={disabled}
      readOnly={readOnly}
      footer={footer}
    />
  );
}
