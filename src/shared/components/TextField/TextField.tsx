import type { JSX, Ref } from 'react';

import FieldFrame from '../FieldFrame/FieldFrame';

interface TextFieldProps {
  readonly label: string;
  readonly type: 'date' | 'email' | 'text';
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
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => (
        <input
          {...control}
          ref={ref}
          type={type}
          className="app-text-field__input"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FieldFrame>
  );
}
