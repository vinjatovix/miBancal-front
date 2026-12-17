import type { I18nKey } from '../../../../i18n/core/types';

export const GREENHOUSE_NAME_MAX_LENGTH = 100;

export interface GreenhouseFormData {
  readonly name: string;
  readonly width: string;
  readonly height: string;
}

export interface GreenhouseFormValues {
  readonly name: string;
  readonly width: number;
  readonly height: number;
}

export type GreenhouseFormErrors = Partial<
  Record<keyof GreenhouseFormData, I18nKey>
>;

export type GreenhouseFormResult =
  | { readonly ok: true; readonly values: GreenhouseFormValues }
  | { readonly ok: false; readonly errors: GreenhouseFormErrors };

function positiveNumber(value: string): number | null {
  const trimmed = value.trim();
  const parsed = trimmed === '' ? Number.NaN : Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function nameError(name: string): I18nKey | null {
  if (name === '') return 'bed.layout.greenhouse.form.name_required';
  return name.length > GREENHOUSE_NAME_MAX_LENGTH
    ? 'bed.layout.greenhouse.form.name_too_long'
    : null;
}

export function validateGreenhouseForm(
  data: GreenhouseFormData
): GreenhouseFormResult {
  const name = data.name.trim();
  const width = positiveNumber(data.width);
  const height = positiveNumber(data.height);
  const errors: GreenhouseFormErrors = {
    ...(nameError(name) ? { name: nameError(name) ?? undefined } : {}),
    ...(width === null
      ? { width: 'bed.layout.greenhouse.form.width_invalid' as const }
      : {}),
    ...(height === null
      ? { height: 'bed.layout.greenhouse.form.height_invalid' as const }
      : {})
  };
  if (width === null || height === null || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, values: { name, width, height } };
}
