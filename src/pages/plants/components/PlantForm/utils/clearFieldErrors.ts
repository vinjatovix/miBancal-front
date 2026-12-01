import type { PlantFormState } from '../types';

const ANOMALY_ROW_ERROR_PREFIX = 'anomaly_';
const THERMAL_ERROR_PREFIX = 'thermal';
const THERMAL_FIELDS: ReadonlySet<keyof PlantFormState> = new Set([
  'thermal',
  'thermalEnabled'
]);

export function isThermalField(field: keyof PlantFormState): boolean {
  return THERMAL_FIELDS.has(field);
}

function isErrorOfField(key: string, field: keyof PlantFormState): boolean {
  if (key === field) return true;
  if (field === 'anomalies') return key.startsWith(ANOMALY_ROW_ERROR_PREFIX);
  return isThermalField(field) && key.startsWith(THERMAL_ERROR_PREFIX);
}

export function clearFieldErrors(
  errors: Record<string, string>,
  field: keyof PlantFormState
): Record<string, string> {
  const keys = Object.keys(errors);
  if (!keys.some((key) => isErrorOfField(key, field))) return errors;
  return Object.fromEntries(
    Object.entries(errors).filter(([key]) => !isErrorOfField(key, field))
  );
}

export function mergeThermalErrors(
  errors: Record<string, string>,
  thermalErrors: Record<string, string>
): Record<string, string> {
  return { ...clearFieldErrors(errors, 'thermal'), ...thermalErrors };
}
