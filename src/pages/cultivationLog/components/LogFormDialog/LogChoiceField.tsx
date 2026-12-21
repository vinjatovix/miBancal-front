import { useId } from 'react';

import Select from '../../../../shared/components/Select/Select';
import { describedBy } from '../../../../shared/utils/describedBy';
import type { LogFormField } from '../../utils/logForm';
import type { LogFieldError as FieldError } from '../../utils/validateLogForm';
import LogFieldError from './LogFieldError';

export interface LogChoiceOption {
  readonly value: string;
  readonly label: string;
}

export interface LogChoiceFieldProps {
  readonly field: LogFormField;
  readonly label: string;
  readonly value: string;
  readonly placeholder: string;
  readonly options: readonly LogChoiceOption[];
  readonly error?: FieldError;
  readonly today: string;
  readonly isDisabled?: boolean;
  readonly onChange: (value: string) => void;
}

export default function LogChoiceField({
  field,
  label,
  value,
  placeholder,
  options,
  error,
  today,
  isDisabled = false,
  onChange
}: LogChoiceFieldProps) {
  const selectId = useId();
  const errorId = useId();
  return (
    <div className="log-form__field">
      <label htmlFor={selectId} className="log-form__label">
        {label}
      </label>
      <Select
        id={selectId}
        value={value}
        disabled={isDisabled}
        placeholder={placeholder}
        options={options}
        isInvalid={error !== undefined}
        aria-describedby={describedBy(error && errorId)}
        onChange={(event) => onChange(event.target.value)}
      />
      <LogFieldError id={errorId} field={field} error={error} today={today} />
    </div>
  );
}
