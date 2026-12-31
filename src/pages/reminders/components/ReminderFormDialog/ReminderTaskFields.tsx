import { t } from '../../../../i18n/core/t';
import TextArea from '../../../../shared/components/TextArea/TextArea';
import TextField from '../../../../shared/components/TextField/TextField';
import type { ReminderType } from '../../../../types/Reminder/Reminder';
import JournalTypeField from '../../../journal/components/JournalTypeField/JournalTypeField';
import {
  reminderTypesFor,
  type ReminderFormValues
} from '../../utils/reminderFormValues';
import type { ReminderFormErrorTexts } from '../../utils/reminderFormTexts';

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
      <JournalTypeField
        label={t('reminder.form.type')}
        value={values.type}
        placeholder={t('reminder.form.choose')}
        types={reminderTypesFor(values.target)}
        disabled={typeLockText !== undefined}
        hint={typeLockText}
        error={errors.type}
        onChange={onTypeChange}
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
