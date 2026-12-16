import type { ReactElement } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import type { BedFormData } from '../../../pages/beds/utils/bedFormShape';
import { tValue, type ValueGroup } from '../../../i18n/core/tValue';
import Select, {
  type SelectOption
} from '../../../shared/components/Select/Select';
import { BED_ENVIRONMENTS, BED_TYPES } from '../../../types/Bed/Bed';

import './bedClassificationFields.css';

export type BedClassification = Pick<BedFormData, 'bedType' | 'environment'>;

export type BedClassificationField = keyof BedClassification;

export interface BedClassificationFieldsProps extends BedClassification {
  readonly idPrefix: string;
  readonly environmentError?: string;
  readonly onChange: <K extends BedClassificationField>(
    field: K,
    value: BedFormData[K]
  ) => void;
}

function toOptions(
  group: ValueGroup,
  values: readonly string[]
): readonly SelectOption[] {
  return values.map((value) => ({ value, label: tValue(group, value) }));
}

function pick<T extends string>(values: readonly T[], raw: string): T | '' {
  return values.find((value) => value === raw) ?? '';
}

export default function BedClassificationFields({
  idPrefix,
  bedType,
  environment,
  environmentError,
  onChange
}: BedClassificationFieldsProps): ReactElement {
  const typeId = `${idPrefix}-bed-type`;
  const environmentId = `${idPrefix}-environment`;

  return (
    <fieldset className="bed-classification-fields">
      <legend className="sr-only">{t('bed.form.classification_group')}</legend>
      <div className="bed-create-drawer__field">
        <label htmlFor={typeId} className="bed-create-drawer__label">
          {t('bed.form.type_label')}
        </label>
        <Select
          id={typeId}
          value={bedType}
          placeholder={t('bed.form.not_stated')}
          options={toOptions('bed.typeValues', BED_TYPES)}
          onChange={(event) =>
            onChange('bedType', pick(BED_TYPES, event.target.value))
          }
        />
      </div>
      <div className="bed-create-drawer__field">
        <label htmlFor={environmentId} className="bed-create-drawer__label">
          {t('bed.form.environment_label')}
        </label>
        <Select
          id={environmentId}
          value={environment}
          isInvalid={Boolean(environmentError)}
          placeholder={t('bed.form.not_stated')}
          options={toOptions('bed.environmentValues', BED_ENVIRONMENTS)}
          onChange={(event) =>
            onChange('environment', pick(BED_ENVIRONMENTS, event.target.value))
          }
        />
        {environmentError && (
          <span className="bed-create-drawer__error-text" role="alert">
            {t(environmentError as I18nKey)}
          </span>
        )}
      </div>
    </fieldset>
  );
}
