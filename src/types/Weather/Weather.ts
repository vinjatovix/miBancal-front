export interface WeatherCoordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export interface WeatherTemperature {
  readonly min?: number;
  readonly max?: number;
  readonly mean?: number;
}

export interface WeatherSoilLayer {
  readonly fromCm: number;
  readonly toCm: number;
  readonly mean: number;
}

export type WeatherSoilLayers = readonly WeatherSoilLayer[];

export interface WeatherMinMaxMean {
  readonly min?: number;
  readonly max?: number;
  readonly mean?: number;
}

export interface WeatherVapourPressureDeficit {
  readonly max: number;
}

export interface WeatherPhotoperiod {
  readonly daylightSeconds?: number;
  readonly sunshineSeconds?: number;
  readonly sunrise?: string;
  readonly sunset?: string;
}

export interface WeatherWind {
  readonly speedMax?: number;
  readonly gustsMax?: number;
}

export interface WeatherSolarRadiation {
  readonly shortwaveSum: number;
}

export interface WeatherLeafWetness {
  readonly probabilityMean: number;
}

export interface WeatherMoon {
  readonly phase: number;
  readonly moonrise?: string;
  readonly moonset?: string;
}

export type WeatherVariable =
  | 'et0'
  | 'vpd'
  | 'soilTemperature'
  | 'soilMoisture'
  | 'photoperiod'
  | 'relativeHumidity'
  | 'precipitationProbability'
  | 'precipitationHours'
  | 'wind'
  | 'solarRadiation'
  | 'weatherCode'
  | 'leafWetness'
  | 'moon';

export const WEATHER_VARIABLES: readonly WeatherVariable[] = [
  'et0',
  'vpd',
  'soilTemperature',
  'soilMoisture',
  'photoperiod',
  'relativeHumidity',
  'precipitationProbability',
  'precipitationHours',
  'wind',
  'solarRadiation',
  'weatherCode',
  'leafWetness',
  'moon'
];

export type WeatherEndpoint = 'forecast' | 'history';

export const WEATHER_VARIABLE_APPLICABILITY: Record<
  WeatherVariable,
  'forecast' | 'history' | 'both'
> = {
  et0: 'both',
  vpd: 'both',
  soilTemperature: 'both',
  soilMoisture: 'both',
  photoperiod: 'both',
  relativeHumidity: 'both',
  precipitationProbability: 'forecast',
  precipitationHours: 'both',
  wind: 'both',
  solarRadiation: 'both',
  weatherCode: 'both',
  leafWetness: 'forecast',
  moon: 'both'
};

export function isApplicable(
  variable: WeatherVariable,
  endpoint: WeatherEndpoint
): boolean {
  const applicability = WEATHER_VARIABLE_APPLICABILITY[variable];
  return applicability === 'both' || applicability === endpoint;
}

export function applicableVariables(
  endpoint: WeatherEndpoint
): readonly WeatherVariable[] {
  return WEATHER_VARIABLES.filter((variable) =>
    isApplicable(variable, endpoint)
  );
}

export interface WeatherForecastDay {
  readonly date: string;
  readonly temperature: WeatherTemperature;
  readonly precipitation?: number;
  readonly et0?: number;
  readonly vpd?: WeatherVapourPressureDeficit;
  readonly soilTemperature?: WeatherSoilLayers;
  readonly soilMoisture?: WeatherSoilLayers;
  readonly photoperiod?: WeatherPhotoperiod;
  readonly relativeHumidity?: WeatherMinMaxMean;
  readonly precipitationProbability?: WeatherMinMaxMean;
  readonly precipitationHours?: number;
  readonly wind?: WeatherWind;
  readonly solarRadiation?: WeatherSolarRadiation;
  readonly weatherCode?: number;
  readonly leafWetness?: WeatherLeafWetness;
  readonly moon?: WeatherMoon;
}

export interface WeatherCacheMeta {
  readonly stale: boolean;
  readonly generatedAt: string;
  readonly expiresAt: string;
}

export interface WeatherForecastResponse {
  readonly cell: string;
  readonly coordinates: WeatherCoordinates;
  readonly source: 'open-meteo';
  readonly cache: WeatherCacheMeta;
  readonly days: readonly WeatherForecastDay[];
}

export interface WeatherHistoryDay {
  readonly date: string;
  readonly temperature: WeatherTemperature;
  readonly precipitation?: number;
  readonly et0?: number;
  readonly vpd?: WeatherVapourPressureDeficit;
  readonly soilTemperature?: WeatherSoilLayers;
  readonly soilMoisture?: WeatherSoilLayers;
  readonly photoperiod?: WeatherPhotoperiod;
  readonly relativeHumidity?: WeatherMinMaxMean;
  readonly precipitationHours?: number;
  readonly wind?: WeatherWind;
  readonly solarRadiation?: WeatherSolarRadiation;
  readonly weatherCode?: number;
  readonly moon?: WeatherMoon;
}

export interface WeatherHistoryRange {
  readonly from: string;
  readonly to: string;
}

export interface WeatherUncoveredRange {
  readonly from: string;
  readonly to: string;
}

export interface WeatherHistoryResponse {
  readonly cell: string;
  readonly coordinates: WeatherCoordinates;
  readonly range: WeatherHistoryRange;
  readonly days: readonly WeatherHistoryDay[];
  readonly uncovered: readonly WeatherUncoveredRange[];
}

export interface WeatherForecastParams {
  readonly latitude: number;
  readonly longitude: number;
  readonly days?: number;
  readonly variables?: readonly WeatherVariable[];
}

export interface WeatherHistoryParams {
  readonly latitude: number;
  readonly longitude: number;
  readonly from: string;
  readonly to: string;
  readonly variables?: readonly WeatherVariable[];
}
