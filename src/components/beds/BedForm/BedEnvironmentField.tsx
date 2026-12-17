import type { ReactElement } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { tValue } from '../../../i18n/core/tValue';
import Select, {
  type SelectOption
} from '../../../shared/components/Select/Select';
import { BED_ENVIRONMENTS, type BedEnvironment } from '../../../types/Bed/Bed';

export interface BedEnvironmentFieldProps {
  readonly idPrefix: string;
  readonly value: BedEnvironment | '';
  readonly error?: string;
  readonly onChange: (value: BedEnvironment | '') => void;
}

function environmentOptions(): readonly SelectOption[] {
  return BED_ENVIRONMENTS.map((value) => ({
    value,
    label: tValue('bed.environmentValues', value)
  }));
}

function toEnvironment(raw: string): BedEnvironment | '' {
  return BED_ENVIRONMENTS.find((value) => value === raw) ?? '';
}

export default function BedEnvironmentField({
  idPrefix,
  value,
  error,
  onChange
}: BedEnvironmentFieldProps): ReactElement {
  const id = `${idPrefix}-environment`;
  return (
    <div className="bed-create-drawer__field">
      <label htmlFor={id} className="bed-create-drawer__label">
        {t('bed.form.environment_label')}
      </label>
      <Select
        id={id}
        value={value}
        isInvalid={Boolean(error)}
        placeholder={t('bed.form.not_stated')}
        options={environmentOptions()}
        onChange={(event) => onChange(toEnvironment(event.target.value))}
      />
      {error && (
        <span className="bed-create-drawer__error-text" role="alert">
          {t(error as I18nKey)}
        </span>
      )}
    </div>
  );
}
