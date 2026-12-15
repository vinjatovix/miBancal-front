import type { ReactElement } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import {
  SIZE_FIELDS_BY_SHAPE,
  type BedFormData,
  type BedFormShapeKind,
  type BedSizeField
} from '../../../pages/beds/utils/bedFormShape';
import type { BedFormErrors } from '../../../pages/beds/utils/validateBedForm';
import Select, {
  type SelectOption
} from '../../../shared/components/Select/Select';
import {
  isKnownBedShapeKind,
  KNOWN_BED_SHAPE_KINDS,
  type KnownBedShapeKind
} from '../../../types/Bed/BedShape';
import BedEditField from '../BedEditDrawer/BedEditField';

import './bedShapeFields.css';

export type BedShapeField = BedSizeField | 'depth';

export interface BedShapeFieldsProps {
  readonly idPrefix: string;
  readonly values: Pick<BedFormData, 'shapeKind' | BedShapeField>;
  readonly errors: BedFormErrors;
  readonly onShapeKindChange: (kind: KnownBedShapeKind) => void;
  readonly onFieldChange: (field: BedShapeField, value: string) => void;
}

interface DimensionFieldConfig {
  readonly labelKey: I18nKey;
  readonly placeholderKey: I18nKey;
}

const DIMENSION_FIELDS: Readonly<Record<BedShapeField, DimensionFieldConfig>> =
  {
    width: {
      labelKey: 'bed.form.width_label',
      placeholderKey: 'bed.form.width_placeholder'
    },
    height: {
      labelKey: 'bed.form.height_label',
      placeholderKey: 'bed.form.height_placeholder'
    },
    diameter: {
      labelKey: 'bed.form.diameter_label',
      placeholderKey: 'bed.form.diameter_placeholder'
    },
    depth: {
      labelKey: 'bed.form.depth_label',
      placeholderKey: 'bed.form.depth_placeholder'
    }
  };

const SHAPE_LABELS: Readonly<Record<BedFormShapeKind, I18nKey>> = {
  rectangle: 'bed.form.shape.rectangle',
  circle: 'bed.form.shape.circle',
  unknown: 'bed.form.shape.unknown'
};

function shapeOptions(current: BedFormShapeKind): readonly SelectOption[] {
  const known = KNOWN_BED_SHAPE_KINDS.map((kind) => ({
    value: kind,
    label: t(SHAPE_LABELS[kind])
  }));
  if (isKnownBedShapeKind(current)) return known;
  return [
    { value: current, label: t(SHAPE_LABELS[current]), disabled: true },
    ...known
  ];
}

export default function BedShapeFields({
  idPrefix,
  values,
  errors,
  onShapeKindChange,
  onFieldChange
}: BedShapeFieldsProps): ReactElement {
  const shapeId = `${idPrefix}-shape`;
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
          options={shapeOptions(values.shapeKind)}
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
        {fields.map((field) => (
          <BedEditField
            key={field}
            id={`${idPrefix}-${field}`}
            type="number"
            labelKey={DIMENSION_FIELDS[field].labelKey}
            placeholderKey={DIMENSION_FIELDS[field].placeholderKey}
            value={values[field]}
            error={errors[field]}
            onChange={(value) => onFieldChange(field, value)}
          />
        ))}
      </div>
    </div>
  );
}
