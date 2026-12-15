import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import {
  REMINDER_TARGET_CHOICES,
  type ReminderTargetChoice
} from '../../utils/reminderForm';
import { reminderTargetKey } from '../../utils/reminderTexts';

export interface ReminderTargetChoiceFieldProps {
  readonly target: ReminderTargetChoice;
  readonly onChange: (target: ReminderTargetChoice) => void;
}

export default function ReminderTargetChoiceField({
  target,
  onChange
}: ReminderTargetChoiceFieldProps) {
  const name = useId();
  return (
    <fieldset className="reminder-form__scope" role="radiogroup">
      <legend className="reminder-form__label">
        {t('reminder.form.scope')}
      </legend>
      {REMINDER_TARGET_CHOICES.map((value) => (
        <label key={value} className="reminder-form__option">
          <input
            type="radio"
            name={name}
            value={value}
            checked={target === value}
            onChange={() => onChange(value)}
          />
          <span>{t(reminderTargetKey(value))}</span>
        </label>
      ))}
    </fieldset>
  );
}
