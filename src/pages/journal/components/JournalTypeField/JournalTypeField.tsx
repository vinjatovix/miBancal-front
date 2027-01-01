import { t } from '../../../../i18n/core/t';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import { groupTaskTypes } from '../../utils/taskTypeGroups';
import { taskTypeKey, type TaskType } from '../../utils/taskTypes';

export interface JournalTypeFieldProps<T extends TaskType> {
  readonly label: string;
  readonly placeholder: string;
  readonly types: readonly T[];
  readonly value: T | '';
  readonly disabled?: boolean;
  readonly hint?: string;
  readonly error?: string;
  readonly onChange: (type: T | '') => void;
}

export default function JournalTypeField<T extends TaskType>({
  types,
  onChange,
  ...field
}: JournalTypeFieldProps<T>) {
  return (
    <SelectField
      {...field}
      density="compact"
      onChange={(value) => onChange(types.find((type) => type === value) ?? '')}
    >
      {groupTaskTypes(types).map((group) => (
        <optgroup key={group.titleKey} label={t(group.titleKey)}>
          {group.types.map((type) => (
            <option key={type} value={type}>
              {t(taskTypeKey(type))}
            </option>
          ))}
        </optgroup>
      ))}
    </SelectField>
  );
}
