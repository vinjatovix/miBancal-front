import type { JSX } from 'react';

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
  readonly error?: string;
  readonly onChange: (day: string) => void;
}

export default function CropDayField({
  label,
  day,
  today,
  plannedNotice,
  error,
  onChange
}: CropDayFieldProps): JSX.Element {
  const isPlanned = isCalendarDate(day) && day > today;
  return (
    <TextField
      label={label}
      type="date"
      value={day}
      onChange={onChange}
      hint={
        isPlanned ? plannedNotice(formatCalendarDay(day, today)) : undefined
      }
      error={error}
    />
  );
}
