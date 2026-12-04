import { useState, type ReactElement, type SubmitEvent } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { useBedMutations } from '../../../pages/beds/hooks/useBedMutations';
import { buildBedPatch } from '../../../pages/beds/utils/buildBedPatch';
import { mapBedError } from '../../../pages/beds/utils/mapBedError';
import {
  validateBedForm,
  type BedFormData,
  type BedFormErrors,
  type BedFormField
} from '../../../pages/beds/utils/validateBedForm';
import Button from '../../../shared/components/Button/Button';
import { useToast } from '../../../shared/toast/useToast';
import type { Bed } from '../../../types/Bed/Bed';
import BedEditField from './BedEditField';
import BedEditLocationField from './BedEditLocationField';

export interface BedEditFormProps {
  readonly bed: Bed;
  readonly etag: string;
  readonly onClose: () => void;
  readonly onSaved?: () => void;
  readonly onConflict: () => void;
}

interface FieldConfig {
  readonly field: Exclude<BedFormField, 'locationId'>;
  readonly type: 'text' | 'number';
  readonly labelKey: I18nKey;
  readonly placeholderKey: I18nKey;
}

const FIELDS: readonly FieldConfig[] = [
  {
    field: 'name',
    type: 'text',
    labelKey: 'bed.form.name_label',
    placeholderKey: 'bed.form.name_placeholder'
  },
  {
    field: 'width',
    type: 'number',
    labelKey: 'bed.form.width_label',
    placeholderKey: 'bed.form.width_placeholder'
  },
  {
    field: 'height',
    type: 'number',
    labelKey: 'bed.form.height_label',
    placeholderKey: 'bed.form.height_placeholder'
  },
  {
    field: 'depth',
    type: 'number',
    labelKey: 'bed.form.depth_label',
    placeholderKey: 'bed.form.depth_placeholder'
  }
];

function initialValues(bed: Bed): BedFormData {
  return {
    name: bed.name,
    width: String(bed.width),
    height: String(bed.height),
    depth: String(bed.depth),
    locationId: bed.locationId ?? ''
  };
}

export default function BedEditForm({
  bed,
  etag,
  onClose,
  onSaved,
  onConflict
}: BedEditFormProps): ReactElement {
  const { update } = useBedMutations();
  const { showSuccessToast, showErrorToast } = useToast();
  const [values, setValues] = useState(() => initialValues(bed));
  const [errors, setErrors] = useState<BedFormErrors>({});

  const changeField = (field: BedFormField, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleSaveError = (error: unknown) => {
    const mapped = mapBedError(error);
    if (mapped.isConflict) {
      showErrorToast(error, t('bed.edit.conflict'));
      onConflict();
      return;
    }
    if (mapped.isHandled) {
      setErrors(mapped.fieldErrors);
      return;
    }
    showErrorToast(error, t('bed.edit.error'));
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    const result = validateBedForm(values);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    const patch = buildBedPatch(bed, values);
    if (Object.keys(patch).length === 0) {
      onClose();
      return;
    }
    try {
      await update.mutateAsync({
        id: bed.id,
        patch,
        etag,
        locationId: bed.locationId
      });
      showSuccessToast(t('bed.edit.success'));
      onSaved?.();
      onClose();
    } catch (error) {
      handleSaveError(error);
    }
  };

  return (
    <dialog
      className="bed-create-drawer__dialog"
      open
      aria-modal="true"
      aria-labelledby="bed-edit-title"
    >
      <div className="bed-create-drawer__header">
        <div className="bed-create-drawer__title-group">
          <h2 id="bed-edit-title" className="bed-create-drawer__title">
            {t('bed.edit.title')}
          </h2>
          <p className="bed-create-drawer__subtitle">
            {t('bed.edit.subtitle', { name: bed.name })}
          </p>
        </div>
        <Button
          variant="neutral"
          size="sm"
          icon="close"
          aria-label={t('bed.edit.close')}
          onClick={onClose}
        />
      </div>

      <form
        id="bed-edit-form"
        className="bed-create-drawer__form"
        onSubmit={handleSubmit}
        noValidate
      >
        {FIELDS.map(({ field, type, labelKey, placeholderKey }) => (
          <BedEditField
            key={field}
            id={`bed-edit-${field}`}
            type={type}
            labelKey={labelKey}
            placeholderKey={placeholderKey}
            value={values[field]}
            error={errors[field]}
            onChange={(value) => changeField(field, value)}
          />
        ))}
        <BedEditLocationField
          value={values.locationId}
          error={errors.locationId}
          onChange={(value) => changeField('locationId', value)}
        />
      </form>

      <div className="bed-create-drawer__footer">
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('bed.form.cancel')}
        </Button>
        <Button
          type="submit"
          form="bed-edit-form"
          variant="primary"
          disabled={update.isPending}
        >
          {update.isPending ? t('bed.edit.submitting') : t('bed.edit.submit')}
        </Button>
      </div>
    </dialog>
  );
}
