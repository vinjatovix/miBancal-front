import type {
  ReminderFieldError as FieldError,
  ReminderFormField
} from '../../utils/reminderForm';
import { fieldErrorText } from '../../utils/reminderFormTexts';

export interface ReminderFieldErrorProps {
  readonly id: string;
  readonly field: ReminderFormField;
  readonly error?: FieldError;
}

export default function ReminderFieldError({
  id,
  field,
  error
}: ReminderFieldErrorProps) {
  if (!error) return null;
  return (
    <p id={id} role="alert" className="reminder-form__error">
      {fieldErrorText(field, error)}
    </p>
  );
}
