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
  'riskSeason',
  'riskSeasonMonths',
  'riskSeasonMeanTemperature',
  'riskSeasonTempMin',
  'riskSeasonTempMax',
  'riskSeasonApproximate',
  'riskSeasonSources',
  'infectionCriteria',
  'infectionConsecutiveDays',
  'infectionMinTemp',
  'infectionMeanTemperature',
  'infectionMeanTempMin',
  'infectionMeanTempMax',
  'infectionHumidHours',
  'infectionMinPrecipitation',
  'infectionApproximate',
  'infectionSources',
  ...ANOMALY_TEXT_LIST_FIELDS
]);

function mapNestedErrorKey(key: string): string {
  if (key.startsWith('riskSeason.months')) return 'riskSeasonMonths';
  if (key === 'riskSeason.meanTemperature.min') return 'riskSeasonTempMin';
  if (key === 'riskSeason.meanTemperature.max') return 'riskSeasonTempMax';
  if (key.startsWith('riskSeason.meanTemperature'))
    return 'riskSeasonMeanTemperature';
  if (key.startsWith('riskSeason.sources')) return 'riskSeasonSources';
  if (key.startsWith('riskSeason.approximate')) return 'riskSeasonApproximate';
  if (key.startsWith('infectionCriteria.consecutiveDays'))
    return 'infectionConsecutiveDays';
  if (key.startsWith('infectionCriteria.minimumTemperature'))
    return 'infectionMinTemp';
  if (key === 'infectionCriteria.meanTemperature.min')
    return 'infectionMeanTempMin';
  if (key === 'infectionCriteria.meanTemperature.max')
    return 'infectionMeanTempMax';
  if (key.startsWith('infectionCriteria.meanTemperature'))
    return 'infectionMeanTemperature';
  if (key.startsWith('infectionCriteria.humidHours'))
    return 'infectionHumidHours';
  if (key.startsWith('infectionCriteria.minimumPrecipitation'))
    return 'infectionMinPrecipitation';
  if (key.startsWith('infectionCriteria.sources')) return 'infectionSources';
  if (key.startsWith('infectionCriteria.approximate'))
    return 'infectionApproximate';
  return key.split(/[.[]/)[0];
}

export function normalizeAnomalyApiErrors(
  errors: Record<string, string>
): NormalizedAnomalyErrors {
  const fieldErrors: Record<string, string> = {};
  const unmappedErrors: string[] = [];

  for (const [key, message] of Object.entries(errors)) {
    const field = mapNestedErrorKey(key);
    if (KNOWN_ANOMALY_FORM_FIELDS.has(field)) {
      fieldErrors[field] = message;
    } else {
      unmappedErrors.push(message);
    }
  }

  return { fieldErrors, unmappedErrors };
}
