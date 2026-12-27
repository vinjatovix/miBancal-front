import type { LogFormField } from '../../utils/logForm';
import { logFieldErrorText } from '../../utils/logFormTexts';
import type { LogFieldError as FieldError } from '../../utils/validateLogForm';

export interface LogFieldErrorProps {
  readonly id: string;
  readonly field: LogFormField;
  readonly error?: FieldError;
  readonly today: string;
}

export default function LogFieldError({
  id,
  field,
  error,
  today
}: LogFieldErrorProps) {
  if (!error) return null;
  return (
    <p id={id} role="alert" className="log-form__error">
      {logFieldErrorText(field, error, today)}
    </p>
  );
}
