import type { JSX, Ref } from 'react';

import FieldFrame, { type FieldTexts } from '../FieldFrame/FieldFrame';

const VISIBLE_LINES = 3;

interface TextAreaProps extends FieldTexts {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly ref?: Ref<HTMLTextAreaElement>;
}

export default function TextArea({
  value,
  onChange,
  disabled,
  readOnly,
  ref,
  ...texts
}: TextAreaProps): JSX.Element {
  return (
    <FieldFrame {...texts}>
      {(control) => (
        <textarea
          {...control}
          ref={ref}
          rows={VISIBLE_LINES}
          className="app-field__input app-field__input--multiline"
          value={value}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FieldFrame>
  );
}
