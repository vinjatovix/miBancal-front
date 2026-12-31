import { useId, type JSX, type ReactNode } from 'react';

import { describedBy } from '../../utils/describedBy';

import './radioField.css';

export interface RadioOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly hint?: string;
  readonly notice?: ReactNode;
  readonly disabled?: boolean;
}

export interface RadioFieldProps<T extends string> {
  readonly label: string;
  readonly value: T | null;
  readonly options: readonly RadioOption<T>[];
  readonly hint?: string;
  readonly readOnly?: boolean;
  readonly onChange: (value: T) => void;
}

interface RadioChoiceProps {
  readonly name: string;
  readonly option: RadioOption<string>;
  readonly isChecked: boolean;
  readonly isReadOnly: boolean;
  readonly onChoose: () => void;
}

function RadioChoice({
  name,
  option: { value, label, hint, notice, disabled },
  isChecked,
  isReadOnly,
  onChoose
}: RadioChoiceProps): JSX.Element {
  const hintId = `${name}-${value}-hint`;
  const noticeId = `${name}-${value}-notice`;
  return (
    <div className="app-radio-field__choice">
      <label className="app-radio-field__option">
        <input
          type="radio"
          name={name}
          value={value}
          checked={isChecked}
          disabled={disabled}
          aria-disabled={isReadOnly || undefined}
          aria-describedby={describedBy(
            hint && hintId,
            Boolean(notice) && noticeId
          )}
          onChange={() => {
            if (!isReadOnly) onChoose();
          }}
        />
        <span>{label}</span>
      </label>
      {hint && (
        <p id={hintId} className="app-radio-field__option-hint">
          {hint}
        </p>
      )}
      {notice !== undefined && (
        <output id={noticeId} className="app-radio-field__notice">
          {notice}
        </output>
      )}
    </div>
  );
}

export default function RadioField<T extends string>({
  label,
  value: selected,
  options,
  hint,
  readOnly = false,
  onChange
}: RadioFieldProps<T>): JSX.Element {
  const name = useId();
  const hintId = `${name}-hint`;
  return (
    <fieldset
      className="app-radio-field"
      role="radiogroup"
      aria-describedby={hint ? hintId : undefined}
    >
      <legend className="app-radio-field__label">{label}</legend>
      {options.map((option) => (
        <RadioChoice
          key={option.value}
          name={name}
          option={option}
          isChecked={option.value === selected}
          isReadOnly={readOnly}
          onChoose={() => onChange(option.value)}
        />
      ))}
      {hint && (
        <p id={hintId} className="app-radio-field__hint">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
