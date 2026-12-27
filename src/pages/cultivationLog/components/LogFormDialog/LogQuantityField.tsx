import { useId } from 'react';

import Select from '../../../../shared/components/Select/Select';
import { describedBy } from '../../../../shared/utils/describedBy';
import type { LogFormField } from '../../utils/logForm';
import type { LogFieldError as FieldError } from '../../utils/validateLogForm';
import LogFieldError from './LogFieldError';

export interface LogQuantityUnit<U extends string> {
  readonly label: string;
  readonly value: U;
  readonly options: readonly U[];
  readonly onChange: (unit: U) => void;
}

export interface LogQuantityFieldProps<U extends string> {
  readonly field: LogFormField;
  readonly label: string;
  readonly value: string;
  readonly error?: FieldError;
  readonly today: string;
  readonly unit?: LogQuantityUnit<U>;
  readonly onChange: (value: string) => void;
}

export default function LogQuantityField<U extends string>({
  field,
  label,
  value,
  error,
  today,
  unit,
  onChange
}: LogQuantityFieldProps<U>) {
  const inputId = useId();
  const unitId = useId();
  const errorId = useId();
  return (
    <div className="log-form__field">
      <label htmlFor={inputId} className="log-form__label">
        {label}
      </label>
      <div className="log-form__quantity">
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          className="log-form__input"
          value={value}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy(error && errorId)}
          onChange={(event) => onChange(event.target.value)}
        />
        {unit && (
          <>
            <label htmlFor={unitId} className="sr-only">
              {unit.label}
            </label>
            <Select
              id={unitId}
              value={unit.value}
              options={unit.options.map((option) => ({
                value: option,
                label: option
              }))}
              onChange={(event) =>
                unit.onChange(
                  unit.options.find(
                    (option) => option === event.target.value
                  ) ?? unit.value
                )
              }
            />
          </>
        )}
      </div>
      <LogFieldError id={errorId} field={field} error={error} today={today} />
    </div>
  );
}
