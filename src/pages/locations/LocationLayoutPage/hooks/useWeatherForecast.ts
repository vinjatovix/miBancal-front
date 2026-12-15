import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { getWeatherForecast } from '../../../../services/weather.service';
import { WEATHER_QUERY_DEFAULTS } from '../../../../shared/reactQuery/queryDefaults';
import { weatherKeys } from '../../../../shared/reactQuery/weatherKeys';
import type {
  WeatherCoordinates,
  WeatherForecastResponse,
  WeatherVariable
} from '../../../../types/Weather/Weather';

export interface UseWeatherForecastParams {
  readonly coordinates: WeatherCoordinates | null;
  readonly days: number;
  readonly active: boolean;
  readonly variables?: readonly WeatherVariable[];
}

export function useWeatherForecast({
  coordinates,
  days,
  active,
  variables
}: UseWeatherForecastParams): UseQueryResult<WeatherForecastResponse> {
  const latitude = coordinates?.latitude ?? 0;
  const longitude = coordinates?.longitude ?? 0;

  return useQuery({
    queryKey: weatherKeys.forecast(latitude, longitude, days, variables),
    queryFn: () => getWeatherForecast({ latitude, longitude, days, variables }),
    enabled: active && coordinates !== null,
    ...WEATHER_QUERY_DEFAULTS
  });
}
