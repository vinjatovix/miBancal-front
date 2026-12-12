import { SIZE_FIELDS_BY_SHAPE, type BedFormData } from './bedFormShape';

export type { BedFormData, BedFormShapeKind } from './bedFormShape';

export type BedFormField = keyof BedFormData;

export type BedFormErrors = Partial<Record<BedFormField, string>>;

export interface BedValidationResult {
  readonly isValid: boolean;
  readonly errors: BedFormErrors;
}

function validateDimension(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'bed.form.errors.dimension_required';
  }
  const parsed = Number(trimmed);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
    return 'bed.form.errors.dimension_invalid';
  }
  if (parsed <= 0) {
    return 'bed.form.errors.dimension_min';
  }
  return undefined;
}

function validateName(name: string): string | undefined {
  const trimmedName = name.trim();
  if (!trimmedName) return 'bed.form.errors.name_required';
  if (trimmedName.length > 200) return 'bed.form.errors.name_too_long';
  return undefined;
}

export function validateBedForm(data: BedFormData): BedValidationResult {
  const errors: BedFormErrors = {};

  const nameError = validateName(data.name);
  if (nameError) {
    errors.name = nameError;
  }

  for (const field of [
    ...SIZE_FIELDS_BY_SHAPE[data.shapeKind],
    'depth'
  ] as const) {
    const dimensionError = validateDimension(data[field]);
    if (dimensionError) {
      errors[field] = dimensionError;
    }
  }

  if (!data.locationId.trim()) {
    errors.locationId = 'bed.form.errors.location_required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
