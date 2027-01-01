import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import SelectField from '../../../../shared/components/SelectField/SelectField';

export interface LogEnumFieldProps<T extends string> {
  readonly label: string;
  readonly placeholder: string;
  readonly values: readonly T[];
  readonly toKey: (value: T) => I18nKey;
  readonly value: T | '';
  readonly error?: string;
  readonly onChange: (value: T | '') => void;
}

export default function LogEnumField<T extends string>({
  values,
  toKey,
  onChange,
  ...field
}: LogEnumFieldProps<T>) {
  return (
    <SelectField
      {...field}
      density="compact"
      options={values.map((value) => ({ value, label: t(toKey(value)) }))}
      onChange={(chosen) =>
        onChange(values.find((value) => value === chosen) ?? '')
      }
    />
  );
}
