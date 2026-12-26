import type { JSX, Ref } from 'react';

import FieldFrame from '../FieldFrame/FieldFrame';

const VISIBLE_LINES = 3;

interface TextAreaProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly hint?: string;
  readonly error?: string;
  readonly disabled?: boolean;
  readonly ref?: Ref<HTMLTextAreaElement>;
}

export default function TextArea({
  label,
  value,
  onChange,
  hint,
  error,
  disabled,
  ref
}: TextAreaProps): JSX.Element {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => (
        <textarea
          {...control}
          ref={ref}
          rows={VISIBLE_LINES}
          className="app-text-field__input app-text-field__input--multiline"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FieldFrame>
  );
}
