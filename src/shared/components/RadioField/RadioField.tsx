import { useId, type JSX } from 'react';

import './radioField.css';

export interface RadioOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

export interface RadioFieldProps<T extends string> {
  readonly label: string;
  readonly value: T;
  readonly options: readonly RadioOption<T>[];
  readonly onChange: (value: T) => void;
}

export default function RadioField<T extends string>({
  label,
  value: selected,
  options,
  onChange
}: RadioFieldProps<T>): JSX.Element {
  const name = useId();
  return (
    <fieldset className="app-radio-field" role="radiogroup">
      <legend className="app-radio-field__label">{label}</legend>
      {options.map(({ value, label: optionLabel }) => (
        <label key={value} className="app-radio-field__option">
          <input
            type="radio"
            name={name}
            value={value}
            checked={value === selected}
            onChange={() => onChange(value)}
          />
          <span>{optionLabel}</span>
        </label>
      ))}
    </fieldset>
  );
}
