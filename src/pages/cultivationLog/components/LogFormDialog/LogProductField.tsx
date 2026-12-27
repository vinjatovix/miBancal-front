import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Select from '../../../../shared/components/Select/Select';
import { describedBy } from '../../../../shared/utils/describedBy';
import type { GardenInputSummary } from '../../../../types/GardenInput/GardenInput';
import type { LogFormValues } from '../../utils/logForm';
import type { LogCatalog } from '../../utils/logNames';
import type { LogFormErrors } from '../../utils/validateLogForm';
import LogFieldError from './LogFieldError';
import LogFieldLoadError from './LogFieldLoadError';

export interface LogProductFieldProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrors;
  readonly catalog: LogCatalog<GardenInputSummary>;
  readonly today: string;
  readonly onChange: (patch: Partial<LogFormValues>) => void;
}

export default function LogProductField({
  values,
  errors,
  catalog,
  today,
  onChange
}: LogProductFieldProps) {
  const selectId = useId();
  const nameId = useId();
  const hintId = useId();
  const errorId = useId();
  const links = describedBy(hintId, errors.product && errorId);
  const isInvalid = errors.product !== undefined;
  return (
    <div className="log-form__field">
      <label htmlFor={selectId} className="log-form__label">
        {t('cultivationLog.form.catalogProduct')}
      </label>
      <Select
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
        isInvalid={isInvalid}
        aria-describedby={links}
        onChange={(event) => onChange({ gardenInputSlug: event.target.value })}
      />
      {Boolean(catalog.error) && (
        <LogFieldLoadError
          text={t('cultivationLog.loadErrors.gardenInputs')}
          onRetry={catalog.retry}
        />
      )}
      <label htmlFor={nameId} className="log-form__label">
        {t('cultivationLog.form.otherProduct')}
      </label>
      <input
        id={nameId}
        type="text"
        className="log-form__input"
        value={values.productName}
        aria-invalid={isInvalid ? 'true' : undefined}
        aria-describedby={links}
        onChange={(event) => onChange({ productName: event.target.value })}
      />
      <p id={hintId} className="log-form__hint">
        {t('cultivationLog.form.productHint')}
      </p>
      <LogFieldError
        id={errorId}
        field="product"
        error={errors.product}
        today={today}
      />
    </div>
  );
}
