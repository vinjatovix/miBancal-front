import { ANOMALY_TEXT_LIST_FIELDS } from '../../../../../types/Anomaly/Anomaly';

export interface NormalizedAnomalyErrors {
  fieldErrors: Record<string, string>;
  unmappedErrors: string[];
}

const KNOWN_ANOMALY_FORM_FIELDS: ReadonlySet<string> = new Set([
  'slug',
  'name',
  'scientificName',
  'category',
  'description',
  'resources',
  'confusedWith',
  'remedies',
  'images',
  'videoResources',
  'articleResources',
  'confusedWithInput',
  ...ANOMALY_TEXT_LIST_FIELDS
]);

function errorFieldKey(key: string): string {
  return key.split(/[.[]/)[0];
}

export function normalizeAnomalyApiErrors(
  errors: Record<string, string>
): NormalizedAnomalyErrors {
  const fieldErrors: Record<string, string> = {};
  const unmappedErrors: string[] = [];

  for (const [key, message] of Object.entries(errors)) {
    const field = errorFieldKey(key);
    if (KNOWN_ANOMALY_FORM_FIELDS.has(field)) {
      fieldErrors[field] = message;
    } else {
      unmappedErrors.push(message);
    }
  }

  return { fieldErrors, unmappedErrors };
}
