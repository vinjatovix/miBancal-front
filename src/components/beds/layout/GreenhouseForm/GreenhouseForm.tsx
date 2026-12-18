import { useState, type JSX, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import Button from '../../../../shared/components/Button/Button';
import BedEditField from '../../BedEditDrawer/BedEditField';
import {
  GREENHOUSE_NAME_MAX_LENGTH,
  validateGreenhouseForm,
  type GreenhouseFormData,
  type GreenhouseFormErrors,
  type GreenhouseFormValues
} from './greenhouseFormValidation';

export type GreenhouseFormMode = 'create' | 'edit';
export type GreenhouseFormField = keyof GreenhouseFormData;
export type GreenhouseRulesValidator = (
  size: Pick<GreenhouseFormValues, 'width' | 'height'>
) => string | null;

export interface GreenhouseFormProps {
  readonly mode: GreenhouseFormMode;
  readonly initial?: GreenhouseFormValues;
  readonly error: string | null;
  readonly invalidFields?: readonly GreenhouseFormField[];
  readonly submitting: boolean;
  readonly validateRules?: GreenhouseRulesValidator;
  readonly onSubmit: (values: GreenhouseFormValues, requestId: string) => void;
  readonly onCancel: () => void;
}

function initialData(initial?: GreenhouseFormValues): GreenhouseFormData {
  return {
    name: initial?.name ?? '',
    width: initial ? String(initial.width) : '',
    height: initial ? String(initial.height) : ''
  };
}

function serverFieldError(
  field: GreenhouseFormField,
  data: GreenhouseFormData
): I18nKey {
  if (field === 'width') return 'bed.layout.greenhouse.form.width_invalid';
  if (field === 'height') return 'bed.layout.greenhouse.form.height_invalid';
  return data.name.trim().length > GREENHOUSE_NAME_MAX_LENGTH
    ? 'bed.layout.greenhouse.form.name_too_long'
    : 'bed.layout.greenhouse.form.name_required';
}

function serverErrors(
  fields: readonly GreenhouseFormField[],
  data: GreenhouseFormData
): GreenhouseFormErrors {
  return Object.fromEntries(
    fields.map((field) => [field, serverFieldError(field, data)])
  );
}

export default function GreenhouseForm({
  mode,
  initial,
  error,
  invalidFields = [],
  submitting,
  validateRules,
  onSubmit,
  onCancel
}: GreenhouseFormProps): JSX.Element {
  const [requestId] = useState(() => crypto.randomUUID());
  const [data, setData] = useState(() => initialData(initial));
  const [clientErrors, setClientErrors] = useState<GreenhouseFormErrors>({});
  const [serverErrorVisible, setServerErrorVisible] = useState(true);
  const [ruleError, setRuleError] = useState<string | null>(null);
  const alert = ruleError ?? (serverErrorVisible ? error : null);
  const errors = { ...serverErrors(invalidFields, data), ...clientErrors };

  const change = (field: GreenhouseFormField) => (value: string) => {
    setData((current) => ({ ...current, [field]: value }));
    setClientErrors((current) => ({ ...current, [field]: undefined }));
    setRuleError(null);
  };

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (submitting) return;
    const result = validateGreenhouseForm(data);
    setServerErrorVisible(result.ok);
    if (!result.ok) {
      setClientErrors(result.errors);
      return;
    }
    setClientErrors({});
    const { width, height } = result.values;
    const broken = validateRules?.({ width, height }) ?? null;
    setRuleError(broken);
    if (!broken) onSubmit(result.values, requestId);
  };

  return (
    <form
      className="bed-create-drawer__form"
      onSubmit={handleSubmit}
      noValidate
    >
      <BedEditField
        id={`${requestId}-name`}
        type="text"
        labelKey="bed.layout.greenhouse.form.name_label"
        placeholderKey="bed.layout.greenhouse.form.name_placeholder"
        value={data.name}
        error={errors.name}
        onChange={change('name')}
      />
      <BedEditField
        id={`${requestId}-width`}
        type="number"
        labelKey="bed.layout.greenhouse.form.width_label"
        placeholderKey="bed.layout.greenhouse.form.width_placeholder"
        value={data.width}
        error={errors.width}
        onChange={change('width')}
      />
      <BedEditField
        id={`${requestId}-height`}
        type="number"
        labelKey="bed.layout.greenhouse.form.height_label"
        placeholderKey="bed.layout.greenhouse.form.height_placeholder"
        value={data.height}
        error={errors.height}
        onChange={change('height')}
      />
      {alert && (
        <p role="alert" className="bed-create-drawer__error-text">
          {alert}
        </p>
      )}
      <div className="bed-create-drawer__footer">
        <Button variant="neutral" onClick={onCancel} disabled={submitting}>
          {t('bed.layout.greenhouse.form.cancel')}
        </Button>
        <Button variant="primary" type="submit" disabled={submitting}>
          {t(
            mode === 'create'
              ? 'bed.layout.greenhouse.form.create_submit'
              : 'bed.layout.greenhouse.form.edit_submit'
          )}
        </Button>
      </div>
    </form>
  );
}
