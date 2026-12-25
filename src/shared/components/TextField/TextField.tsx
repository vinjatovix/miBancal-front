import { useId, type JSX, type Ref } from 'react';

import './textField.css';

interface TextFieldProps {
  readonly label: string;
  readonly type: 'date';
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly hint?: string;
  readonly error?: string;
  readonly disabled?: boolean;
  readonly ref?: Ref<HTMLInputElement>;
}

export default function TextField({
  label,
  type,
  value,
  onChange,
  hint,
  error,
  disabled,
  ref
}: TextFieldProps): JSX.Element {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const descriptionIds = [hint && hintId, error && errorId].filter(Boolean);

  return (
    <div className="app-text-field">
      <label htmlFor={inputId} className="app-text-field__label">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        type={type}
        className="app-text-field__input"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptionIds.join(' ') || undefined}
      />
      {hint && (
        <p id={hintId} className="app-text-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="app-text-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
