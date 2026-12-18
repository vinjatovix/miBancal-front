import type { ReactElement } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import {
  SIZE_FIELDS_BY_SHAPE,
  type BedFormData,
  type BedFormShapeKind
} from '../../../pages/beds/utils/bedFormShape';
import type { BedFormErrors } from '../../../pages/beds/utils/validateBedForm';
import Select, {
  type SelectOption
} from '../../../shared/components/Select/Select';
import {
  isKnownBedShapeKind,
  type KnownBedShapeKind
} from '../../../types/Bed/BedShape';
import BedEditField from '../BedEditDrawer/BedEditField';
import type {
  BedShapeField,
  DimensionText,
  GrowingSpaceProfile
} from './growingSpaceProfiles';

import './bedShapeFields.css';

export interface BedShapeFieldsProps {
  readonly idPrefix: string;
  readonly profile: GrowingSpaceProfile;
  readonly values: Pick<BedFormData, 'shapeKind' | BedShapeField>;
  readonly errors: BedFormErrors;
  readonly onShapeKindChange: (kind: KnownBedShapeKind) => void;
  readonly onFieldChange: (field: BedShapeField, value: string) => void;
}

const UNKNOWN_SHAPE_LABEL: I18nKey = 'bed.form.shape.unknown';

function shapeOptions(
  profile: GrowingSpaceProfile,
  current: BedFormShapeKind
): readonly SelectOption[] {
  const known = profile.shapeOrder.map((kind) => ({
    value: kind,
    label: t(profile.shapeLabelKeys[kind])
  }));
  if (isKnownBedShapeKind(current)) return known;
  return [
    { value: current, label: t(UNKNOWN_SHAPE_LABEL), disabled: true },
    ...known
  ];
}

function dimensionTexts(
  profile: GrowingSpaceProfile,
  shapeKind: BedFormShapeKind
): Readonly<Partial<Record<BedShapeField, DimensionText>>> {
  return profile.dimensions[
    isKnownBedShapeKind(shapeKind) ? shapeKind : 'rectangle'
  ];
}

export default function BedShapeFields({
  idPrefix,
  profile,
  values,
  errors,
  onShapeKindChange,
  onFieldChange
}: BedShapeFieldsProps): ReactElement {
  const shapeId = `${idPrefix}-shape`;
  const texts = dimensionTexts(profile, values.shapeKind);
  const fields: readonly BedShapeField[] = [
    ...SIZE_FIELDS_BY_SHAPE[values.shapeKind],
    'depth'
  ];

  return (
    <div className="bed-shape-fields">
      <div className="bed-create-drawer__field">
        <label htmlFor={shapeId} className="bed-create-drawer__label">
          {t('bed.form.shape_label')}
        </label>
        <Select
          id={shapeId}
          value={values.shapeKind}
          isInvalid={Boolean(errors.shapeKind)}
          options={shapeOptions(profile, values.shapeKind)}
          onChange={(event) => {
            const next = event.target.value;
            if (isKnownBedShapeKind(next)) onShapeKindChange(next);
          }}
        />
        {errors.shapeKind && (
          <span className="bed-create-drawer__error-text" role="alert">
            {t(errors.shapeKind as I18nKey)}
          </span>
        )}
      </div>
      <div className="bed-shape-fields__dimensions">
        {fields.map((field) => {
          const text = texts[field];
          if (!text) return null;
          return (
            <BedEditField
              key={field}
              id={`${idPrefix}-${field}`}
              type="number"
              labelKey={text.labelKey}
              placeholderKey={text.placeholderKey}
              value={values[field]}
              error={errors[field]}
              onChange={(value) => onFieldChange(field, value)}
            />
          );
        })}
      </div>
    </div>
  );
}
