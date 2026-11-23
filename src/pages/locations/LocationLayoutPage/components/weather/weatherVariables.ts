import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';
import type {
  WeatherForecastDay,
  WeatherHistoryDay,
  WeatherVariable
} from '../../../../../types/Weather/Weather';

export type WeatherVariableForm =
  | 'scalar'
  | 'minMaxMean'
  | 'vpd'
  | 'soil'
  | 'photoperiod'
  | 'wind'
  | 'moon'
  | 'weatherCode';

export interface WeatherVariableMeta {
  readonly id: WeatherVariable;
  readonly labelKey: I18nKey;
  readonly unitKey: I18nKey;
  readonly form: WeatherVariableForm;
  readonly chartable: boolean;
  readonly chartValue?: (
    day: WeatherForecastDay | WeatherHistoryDay
  ) => number | undefined;
}

export const WEATHER_VARIABLE_CATALOG: readonly WeatherVariableMeta[] = [
  {
    id: 'et0',
    labelKey: 'weather.variables.et0',
    unitKey: 'weather.units.et0',
    form: 'scalar',
    chartable: true,
    chartValue: (day) => day.et0
  },
  {
    id: 'vpd',
    labelKey: 'weather.variables.vpd',
    unitKey: 'weather.units.vpd',
    form: 'vpd',
    chartable: true,
    chartValue: (day) => day.vpd?.max
  },
  {
    id: 'soilTemperature',
    labelKey: 'weather.variables.soilTemperature',
    unitKey: 'weather.units.soilTemperature',
    form: 'soil',
    chartable: false
  },
  {
    id: 'soilMoisture',
    labelKey: 'weather.variables.soilMoisture',
    unitKey: 'weather.units.soilMoisture',
    form: 'soil',
    chartable: false
  },
  {
    id: 'photoperiod',
    labelKey: 'weather.variables.photoperiod',
    unitKey: 'weather.units.photoperiod',
    form: 'photoperiod',
    chartable: false
  },
  {
    id: 'relativeHumidity',
    labelKey: 'weather.variables.relativeHumidity',
    unitKey: 'weather.units.relativeHumidity',
    form: 'minMaxMean',
    chartable: true,
    chartValue: (day) => day.relativeHumidity?.mean
  },
  {
    id: 'precipitationProbability',
    labelKey: 'weather.variables.precipitationProbability',
    unitKey: 'weather.units.precipitationProbability',
    form: 'minMaxMean',
    chartable: true,
    chartValue: (day) =>
      'precipitationProbability' in day
        ? day.precipitationProbability?.mean
        : undefined
  },
  {
    id: 'precipitationHours',
    labelKey: 'weather.variables.precipitationHours',
    unitKey: 'weather.units.precipitationHours',
    form: 'scalar',
    chartable: false
  },
  {
    id: 'wind',
    labelKey: 'weather.variables.wind',
    unitKey: 'weather.units.wind',
    form: 'wind',
    chartable: true,
    chartValue: (day) => day.wind?.speedMax
  },
  {
    id: 'solarRadiation',
    labelKey: 'weather.variables.solarRadiation',
    unitKey: 'weather.units.solarRadiation',
    form: 'scalar',
    chartable: true,
    chartValue: (day) => day.solarRadiation?.shortwaveSum
  },
  {
    id: 'weatherCode',
    labelKey: 'weather.variables.weatherCode',
    unitKey: 'weather.units.weatherCode',
    form: 'weatherCode',
    chartable: false
  },
  {
    id: 'leafWetness',
    labelKey: 'weather.variables.leafWetness',
    unitKey: 'weather.units.leafWetness',
    form: 'scalar',
    chartable: true,
    chartValue: (day) =>
      'leafWetness' in day ? day.leafWetness?.probabilityMean : undefined
  },
  {
    id: 'moon',
    labelKey: 'weather.variables.moon',
    unitKey: 'weather.units.moon',
    form: 'moon',
    chartable: false
  }
];

const META_BY_ID = new Map<WeatherVariable, WeatherVariableMeta>(
  WEATHER_VARIABLE_CATALOG.map((meta) => [meta.id, meta])
);

export function getWeatherVariableMeta(
  id: WeatherVariable
): WeatherVariableMeta {
  const meta = META_BY_ID.get(id);
  if (!meta) {
    throw new Error(`Unknown weather variable id: ${id}`);
  }
  return meta;
}

export function formatVariableHeader(meta: WeatherVariableMeta): string {
  return withUnit(t(meta.labelKey), t(meta.unitKey));
}

function withUnit(label: string, unit: string): string {
  if (!unit || unit.trim() === '') {
    return label;
  }
  return `${label} (${unit})`;
}
