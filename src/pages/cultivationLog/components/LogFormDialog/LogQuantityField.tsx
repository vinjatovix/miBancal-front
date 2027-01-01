import { useId } from 'react';

import FieldFrame from '../../../../shared/components/FieldFrame/FieldFrame';
import Select from '../../../../shared/components/Select/Select';

import './logQuantityField.css';

export interface LogQuantityUnit<U extends string> {
  readonly label: string;
  readonly value: U;
  readonly options: readonly U[];
  readonly onChange: (unit: U) => void;
}

export interface LogQuantityFieldProps<U extends string> {
  readonly label: string;
  readonly value: string;
  readonly error?: string;
  readonly unit?: LogQuantityUnit<U>;
  readonly onChange: (value: string) => void;
}

function UnitSelect<U extends string>({
  label,
  value,
  options,
  onChange
}: LogQuantityUnit<U>) {
  const id = useId();
  return (
    <>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Select
        id={id}
        value={value}
        options={options.map((option) => ({ value: option, label: option }))}
        onChange={(event) =>
          onChange(
            options.find((option) => option === event.target.value) ?? value
          )
        }
      />
    </>
  );
}

export default function LogQuantityField<U extends string>({
  label,
  value,
  error,
  unit,
  onChange
}: LogQuantityFieldProps<U>) {
  return (
    <FieldFrame density="compact" label={label} error={error}>
      {(control) => (
        <div className="log-quantity">
          <input
            {...control}
            type="text"
            inputMode="decimal"
            className="app-field__input"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
          {unit && <UnitSelect {...unit} />}
        </div>
      )}
    </FieldFrame>
  );
}
