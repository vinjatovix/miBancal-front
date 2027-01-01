import { useId, useLayoutEffect, useRef, type JSX } from 'react';

import './checkbox.css';

interface CheckboxProps {
  readonly label: string;
  readonly checked: boolean;
  readonly indeterminate: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly hint?: string;
  readonly disabled: boolean;
  readonly readOnly?: boolean;
}

export default function Checkbox({
  label,
  checked,
  indeterminate,
  onChange,
  hint,
  disabled,
  readOnly = false
}: CheckboxProps): JSX.Element {
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  });

  return (
    <div className="app-checkbox">
      <label className="app-checkbox__label">
        <input
          ref={inputRef}
          type="checkbox"
          className="app-checkbox__input"
          checked={checked}
          disabled={disabled}
          aria-disabled={readOnly || undefined}
          aria-describedby={hint ? hintId : undefined}
          onChange={(event) => {
            if (readOnly) event.target.indeterminate = indeterminate;
            else onChange(event.target.checked);
          }}
        />
        <span>{label}</span>
      </label>
      {hint && (
        <p id={hintId} className="app-checkbox__hint">
          {hint}
        </p>
      )}
    </div>
  );
}
