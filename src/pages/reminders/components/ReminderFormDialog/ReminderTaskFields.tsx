import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Select from '../../../../shared/components/Select/Select';
import { describedBy } from '../../../../shared/utils/describedBy';
import type { ReminderType } from '../../../../types/Reminder/Reminder';
import {
  REMINDER_TYPES,
  isReminderType
} from '../../../../types/Reminder/reminderValues';
import type {
  ReminderFormErrors,
  ReminderFormValues
} from '../../utils/reminderForm';
import { reminderTypeKey } from '../../utils/reminderTexts';
import ReminderFieldError from './ReminderFieldError';

export interface ReminderTaskFieldsProps {
  readonly values: ReminderFormValues;
  readonly errors: ReminderFormErrors;
  readonly typeLockText?: string;
  readonly onTypeChange: (type: ReminderType | '') => void;
  readonly onDayChange: (scheduledDate: string) => void;
  readonly onNotesChange: (notes: string) => void;
}

export default function ReminderTaskFields({
  values,
  errors,
  typeLockText,
  onTypeChange,
  onDayChange,
  onNotesChange
}: ReminderTaskFieldsProps) {
  const typeId = useId();
  const typeHelpId = useId();
  const typeErrorId = useId();
  const dayId = useId();
  const dayErrorId = useId();
  const notesId = useId();
  const notesErrorId = useId();

  return (
    <>
      <div className="reminder-form__field">
        <label htmlFor={typeId} className="reminder-form__label">
          {t('reminder.form.type')}
        </label>
        <Select
          id={typeId}
          value={values.type}
          placeholder={t('reminder.form.choose')}
          options={REMINDER_TYPES.map((type) => ({
            value: type,
            label: t(reminderTypeKey(type))
          }))}
          disabled={typeLockText !== undefined}
          isInvalid={errors.type !== undefined}
          aria-describedby={describedBy(
            typeLockText !== undefined && typeHelpId,
            errors.type !== undefined && typeErrorId
          )}
          onChange={(event) => {
            const { value } = event.target;
            onTypeChange(isReminderType(value) ? value : '');
          }}
        />
        {typeLockText && (
          <p id={typeHelpId} className="reminder-form__hint">
            {typeLockText}
          </p>
        )}
        <ReminderFieldError id={typeErrorId} field="type" error={errors.type} />
      </div>
      <div className="reminder-form__field">
        <label htmlFor={dayId} className="reminder-form__label">
          {t('reminder.form.day')}
        </label>
        <input
          id={dayId}
          type="date"
          className="reminder-form__input"
          value={values.scheduledDate}
          aria-invalid={errors.scheduledDate !== undefined || undefined}
          aria-describedby={errors.scheduledDate ? dayErrorId : undefined}
          onChange={(event) => onDayChange(event.target.value)}
        />
        <ReminderFieldError
          id={dayErrorId}
          field="scheduledDate"
          error={errors.scheduledDate}
        />
      </div>
      <div className="reminder-form__field">
        <label htmlFor={notesId} className="reminder-form__label">
          {t('reminder.form.notes')}
        </label>
        <textarea
          id={notesId}
          className="reminder-form__input reminder-form__notes"
          rows={4}
          value={values.notes}
          aria-invalid={errors.notes !== undefined || undefined}
          aria-describedby={errors.notes ? notesErrorId : undefined}
          onChange={(event) => onNotesChange(event.target.value)}
        />
        <ReminderFieldError
          id={notesErrorId}
          field="notes"
          error={errors.notes}
        />
      </div>
    </>
  );
}
