import { t } from '../../../../i18n/core/t';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import TextArea from '../../../../shared/components/TextArea/TextArea';
import TextField from '../../../../shared/components/TextField/TextField';
import type { ReminderType } from '../../../../types/Reminder/Reminder';
import {
  REMINDER_TYPES,
  isReminderType
} from '../../../../types/Reminder/reminderValues';
import type { ReminderFormValues } from '../../utils/reminderForm';
import type { ReminderFormErrorTexts } from '../../utils/reminderFormTexts';
import { reminderTypeKey } from '../../utils/reminderTexts';

export interface ReminderTaskFieldsProps {
  readonly values: ReminderFormValues;
  readonly errors: ReminderFormErrorTexts;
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
  return (
    <>
      <SelectField
        density="compact"
        label={t('reminder.form.type')}
        value={values.type}
        placeholder={t('reminder.form.choose')}
        options={REMINDER_TYPES.map((type) => ({
          value: type,
          label: t(reminderTypeKey(type))
        }))}
        disabled={typeLockText !== undefined}
        hint={typeLockText}
        error={errors.type}
        onChange={(value) => onTypeChange(isReminderType(value) ? value : '')}
      />
      <TextField
        density="compact"
        type="date"
        label={t('reminder.form.day')}
        value={values.scheduledDate}
        error={errors.scheduledDate}
        onChange={onDayChange}
      />
      <TextArea
        density="compact"
        label={t('reminder.form.notes')}
        value={values.notes}
        error={errors.notes}
        onChange={onNotesChange}
      />
    </>
  );
}
