import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { getWeatherHistory } from '../../../../services/weather.service';
import { validateHistoryRange } from '../../../../services/weatherQuery';
import { WEATHER_QUERY_DEFAULTS } from '../../../../shared/reactQuery/queryDefaults';
import { weatherKeys } from '../../../../shared/reactQuery/weatherKeys';
import type {
  WeatherCoordinates,
  WeatherHistoryRange,
  WeatherHistoryResponse,
  WeatherVariable
} from '../../../../types/Weather/Weather';

export interface UseWeatherHistoryParams {
  readonly coordinates: WeatherCoordinates | null;
  readonly range: WeatherHistoryRange;
  readonly active: boolean;
  readonly variables?: readonly WeatherVariable[];
}

export function useWeatherHistory({
  coordinates,
  range,
  active,
  variables
}: UseWeatherHistoryParams): UseQueryResult<WeatherHistoryResponse> {
  const latitude = coordinates?.latitude ?? 0;
  const longitude = coordinates?.longitude ?? 0;
  const isRangeValid = validateHistoryRange(range).valid;

  return useQuery({
    queryKey: weatherKeys.history(
      latitude,
      longitude,
      range.from,
      range.to,
      variables
    ),
    queryFn: () =>
      getWeatherHistory({
        latitude,
        longitude,
        from: range.from,
        to: range.to,
        variables
      }),
    enabled: active && coordinates !== null && isRangeValid,
    ...WEATHER_QUERY_DEFAULTS
  });
}
