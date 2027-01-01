import type { JSX, Ref } from 'react';

import FieldFrame, { type FieldTexts } from '../FieldFrame/FieldFrame';

interface TextFieldProps extends FieldTexts {
  readonly type: 'date' | 'email' | 'text';
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly min?: string;
  readonly max?: string;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly ref?: Ref<HTMLInputElement>;
}

export default function TextField({
  type,
  value,
  onChange,
  min,
  max,
  disabled,
  readOnly,
  ref,
  ...texts
}: TextFieldProps): JSX.Element {
  return (
    <FieldFrame {...texts}>
      {(control) => (
        <input
          {...control}
          ref={ref}
          type={type}
          className="app-field__input"
          value={value}
          min={min}
          max={max}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FieldFrame>
  );
}
