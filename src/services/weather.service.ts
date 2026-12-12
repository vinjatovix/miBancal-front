import { QueryBuilder } from '../shared/api/QueryBuilder';
import {
  isApplicable,
  WEATHER_VARIABLES,
  type WeatherEndpoint,
  type WeatherForecastParams,
  type WeatherForecastResponse,
  type WeatherHistoryParams,
  type WeatherHistoryResponse,
  type WeatherVariable
} from '../types/Weather/Weather';
import { apiFetch } from './api';

const WEATHER_PATH = '/api/v1/weather';

function serializeVariables(
  variables: readonly WeatherVariable[] | undefined,
  endpoint: WeatherEndpoint
): string | undefined {
  if (!variables || variables.length === 0) {
    return undefined;
  }
  const applicable = WEATHER_VARIABLES.filter(
    (variable) =>
      variables.includes(variable) && isApplicable(variable, endpoint)
  );
  if (applicable.length === 0) {
    return undefined;
  }
  return applicable.join(',');
}

export async function getWeatherForecast({
  latitude,
  longitude,
  days,
  variables
}: WeatherForecastParams): Promise<WeatherForecastResponse> {
  const query = QueryBuilder.create()
    .add('latitude', latitude)
    .add('longitude', longitude)
    .add('days', days)
    .add('variables', serializeVariables(variables, 'forecast'))
    .build();
  return apiFetch(`${WEATHER_PATH}/forecast?${query}`);
}

export async function getWeatherHistory({
  latitude,
  longitude,
  from,
  to,
  variables
}: WeatherHistoryParams): Promise<WeatherHistoryResponse> {
  const query = QueryBuilder.create()
    .add('latitude', latitude)
    .add('longitude', longitude)
    .add('from', from)
    .add('to', to)
    .add('variables', serializeVariables(variables, 'history'))
    .build();
  return apiFetch(`${WEATHER_PATH}/history?${query}`);
}
