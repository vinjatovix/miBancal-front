import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import {
  FieldError,
  FieldGroup,
  FieldHint,
  FieldLabel
} from '../../../../shared/components/FieldFrame/FieldParts';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import Select from '../../../../shared/components/Select/Select';
import { describedBy } from '../../../../shared/utils/describedBy';
import type { GardenInputSummary } from '../../../../types/GardenInput/GardenInput';
import type { LogFormValues } from '../../utils/logForm';
import type { LogFormErrorTexts } from '../../utils/logFormTexts';
import type { LogCatalog } from '../../utils/logNames';

export interface LogProductFieldProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrorTexts;
  readonly catalog: LogCatalog<GardenInputSummary>;
  readonly onChange: (patch: Partial<LogFormValues>) => void;
}

export default function LogProductField({
  values,
  errors,
  catalog,
  onChange
}: LogProductFieldProps) {
  const selectId = useId();
  const nameId = useId();
  const hintId = useId();
  const errorId = useId();
  const validity = {
    'aria-invalid': errors.product ? true : undefined,
    'aria-describedby': describedBy(hintId, errors.product && errorId)
  };
  return (
    <FieldGroup density="compact">
      <FieldLabel htmlFor={selectId}>
        {t('cultivationLog.form.catalogProduct')}
      </FieldLabel>
      <Select
        {...validity}
        id={selectId}
        value={values.gardenInputSlug}
        disabled={catalog.isLoading}
        placeholder={t(
          catalog.isLoading
            ? 'cultivationLog.entry.loading'
            : 'cultivationLog.form.none'
        )}
        options={catalog.items.map((input) => ({
          value: input.slug,
          label: input.name
        }))}
        onChange={(event) => onChange({ gardenInputSlug: event.target.value })}
      />
      <LoadErrorNotice
        error={catalog.error}
        text={t('cultivationLog.loadErrors.gardenInputs')}
        onRetry={catalog.retry}
      />
      <FieldLabel htmlFor={nameId}>
        {t('cultivationLog.form.otherProduct')}
      </FieldLabel>
      <input
        {...validity}
        id={nameId}
        type="text"
        className="app-field__input"
        value={values.productName}
        onChange={(event) => onChange({ productName: event.target.value })}
      />
      <FieldHint id={hintId}>{t('cultivationLog.form.productHint')}</FieldHint>
      <FieldError id={errorId}>{errors.product}</FieldError>
    </FieldGroup>
  );
}
