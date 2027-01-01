import { useState, type ReactElement, type SubmitEvent } from 'react';

import { t } from '../../../i18n/core/t';
import { useBedMutations } from '../../../pages/beds/hooks/useBedMutations';
import {
  applyShapeKindChange,
  withoutShapeErrors
} from '../../../pages/beds/utils/applyShapeKindChange';
import { buildBedPatch } from '../../../pages/beds/utils/buildBedPatch';
import { mapBedError } from '../../../pages/beds/utils/mapBedError';
import {
  validateBedForm,
  type BedFormErrors,
  type BedFormField
} from '../../../pages/beds/utils/validateBedForm';
import type {
  BedFormData,
  BedFormShapeKind
} from '../../../pages/beds/utils/bedFormShape';
import Button from '../../../shared/components/Button/Button';
import { useToast } from '../../../shared/toast/useToast';
import type { Bed, UpdateBedRequest } from '../../../types/Bed/Bed';
import {
  isKnownBedShapeKind,
  type KnownBedShapeKind
} from '../../../types/Bed/BedShape';
import BedClassificationFields from '../BedForm/BedClassificationFields';
import BedShapeFields from '../BedForm/BedShapeFields';
import { profileForBedType } from '../BedForm/growingSpaceProfiles';
import BedEditField from './BedEditField';
import BedEditLocationField from './BedEditLocationField';

export interface BedEditFormProps {
  readonly bed: Bed;
  readonly etag: string;
  readonly onClose: () => void;
  readonly onSaved?: () => void;
  readonly onConflict: () => void;
}

const FOOTPRINT_FIELDS: readonly (keyof UpdateBedRequest)[] = [
  'shape',
  'width',
  'height',
  'position'
];

function changesFootprint(patch: UpdateBedRequest): boolean {
  return FOOTPRINT_FIELDS.some((field) => patch[field] !== undefined);
}

function initialShapeKind(bed: Bed): BedFormShapeKind {
  return isKnownBedShapeKind(bed.shape.kind) ? bed.shape.kind : 'unknown';
}

function initialValues(bed: Bed): BedFormData {
  return {
    name: bed.name,
    shapeKind: initialShapeKind(bed),
    width: String(bed.width),
    height: String(bed.height),
    diameter: String(Math.min(bed.width, bed.height)),
    depth: String(bed.depth),
    locationId: bed.locationId ?? '',
    bedType: bed.bedType ?? '',
    environment: bed.environment ?? ''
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
  const profile = profileForBedType(values.bedType);

  const changeField = <K extends BedFormField>(
    field: K,
    value: BedFormData[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const changeShapeKind = (kind: KnownBedShapeKind) => {
    setValues((prev) => applyShapeKindChange(prev, kind));
    setErrors(withoutShapeErrors);
  };

  const handleSaveError = (error: unknown, patch: UpdateBedRequest) => {
    const mapped = mapBedError(error, {
      changesFootprint: changesFootprint(patch),
      changesLocation: patch.locationId !== undefined,
      shapeKind: values.shapeKind
    });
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
      handleSaveError(error, patch);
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
          <p className="bed-create-drawer__subtitle">{t(profile.helpKey)}</p>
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
        <BedEditField
          id="bed-edit-name"
          type="text"
          labelKey={profile.nameLabelKey}
          placeholderKey={profile.namePlaceholderKey}
          value={values.name}
          error={errors.name}
          onChange={(value) => changeField('name', value)}
        />
        <BedShapeFields
          idPrefix="bed-edit"
          profile={profile}
          values={values}
          errors={errors}
          onShapeKindChange={changeShapeKind}
          onFieldChange={changeField}
        />
        <BedClassificationFields
          idPrefix="bed-edit"
          bedType={values.bedType}
          environment={values.environment}
          environmentError={errors.environment}
          onChange={changeField}
        />
        <BedEditLocationField
          currentLocationId={bed.locationId}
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
