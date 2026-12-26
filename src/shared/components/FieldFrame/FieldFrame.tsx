import { useId, type JSX, type ReactNode } from 'react';

import '../TextField/textField.css';

interface FieldControl {
  readonly id: string;
  readonly 'aria-invalid': true | undefined;
  readonly 'aria-describedby': string | undefined;
}

interface FieldFrameProps {
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
  readonly children: (control: FieldControl) => ReactNode;
}

export default function FieldFrame({
  label,
  hint,
  error,
  children
}: FieldFrameProps): JSX.Element {
  const controlId = useId();
  const hintId = useId();
  const errorId = useId();
  const descriptionIds = [hint && hintId, error && errorId].filter(Boolean);

  return (
    <div className="app-text-field">
      <label htmlFor={controlId} className="app-text-field__label">
        {label}
      </label>
      {children({
        id: controlId,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': descriptionIds.join(' ') || undefined
      })}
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
