import type { JSX, ReactNode } from 'react';

import FieldFrame, { type FieldTexts } from '../FieldFrame/FieldFrame';
import Select, { type SelectOption } from '../Select/Select';

export interface SelectFieldProps extends FieldTexts {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly options?: readonly SelectOption[];
  readonly placeholder?: string;
  readonly disabled?: boolean;
  readonly children?: ReactNode;
}

export default function SelectField({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  children,
  ...texts
}: SelectFieldProps): JSX.Element {
  return (
    <FieldFrame {...texts}>
      {(control) => (
        <Select
          {...control}
          value={value}
          options={options}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        >
          {children}
        </Select>
      )}
    </FieldFrame>
  );
}
