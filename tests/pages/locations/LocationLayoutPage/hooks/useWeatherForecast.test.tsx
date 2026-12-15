import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useWeatherForecast } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useWeatherForecast';
import { getWeatherForecast } from '../../../../../src/services/weather.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import type { WeatherVariable } from '../../../../../src/types/Weather/Weather';
import {
  buildStaleWeatherForecast,
  buildWeatherForecast
} from '../../../../fixtures/weather/buildWeather';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn()
}));

const mockedGetWeatherForecast = vi.mocked(getWeatherForecast);

const COORDINATES = { latitude: 40.4168, longitude: -3.7038 };

interface Options {
  readonly coordinates?: typeof COORDINATES | null;
  readonly days?: number;
  readonly active?: boolean;
  readonly variables?: readonly WeatherVariable[];
}

function renderForecast({
  coordinates = COORDINATES,
  days = 7,
  active = true,
  variables
}: Options = {}) {
  const queryClient = createTestQueryClient();
  return renderHook(
    (props: { variables?: readonly WeatherVariable[] } = { variables }) =>
      useWeatherForecast({
        coordinates,
        days,
        active,
        variables: props.variables
      }),
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    }
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useWeatherForecast', () => {
  it('obtiene la previsión cuando hay coordenadas y la pestaña Clima está activa', async () => {
    const response = buildWeatherForecast();
    mockedGetWeatherForecast.mockResolvedValue(response);

    const { result } = renderForecast();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedGetWeatherForecast).toHaveBeenCalledWith({
      latitude: 40.4168,
      longitude: -3.7038,
      days: 7,
      variables: undefined
    });
    expect(result.current.data).toEqual(response);
    expect(result.current.data?.cache.stale).toBe(false);
  });

  it('pasa las variables agronómicas al servicio', async () => {
    const response = buildWeatherForecast();
    mockedGetWeatherForecast.mockResolvedValue(response);

    const { result } = renderForecast({
      variables: ['et0', 'relativeHumidity']
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedGetWeatherForecast).toHaveBeenCalledWith({
      latitude: 40.4168,
      longitude: -3.7038,
      days: 7,
      variables: ['et0', 'relativeHumidity']
    });
  });

  it('vuelve a consultar cuando cambia la selección de variables', async () => {
    const response = buildWeatherForecast();
    mockedGetWeatherForecast.mockResolvedValue(response);

    const hook = renderForecast({ variables: ['et0'] });

    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));

    hook.rerender({ variables: ['et0', 'wind'] });

    await waitFor(() =>
      expect(mockedGetWeatherForecast).toHaveBeenCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        days: 7,
        variables: ['et0', 'wind']
      })
    );
  });

  it('propaga una previsión marcada como stale', async () => {
    mockedGetWeatherForecast.mockResolvedValue(buildStaleWeatherForecast());

    const { result } = renderForecast();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.cache.stale).toBe(true);
  });

  it('expone el error cuando el servicio falla', async () => {
    mockedGetWeatherForecast.mockRejectedValue(new ApiError('boom', 503));

    const { result } = renderForecast();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiError);
  });

  it('no consulta sin coordenadas', () => {
    renderForecast({ coordinates: null });

    expect(mockedGetWeatherForecast).not.toHaveBeenCalled();
  });

  it('no consulta mientras la pestaña activa es Plano', () => {
    renderForecast({ active: false });

    expect(mockedGetWeatherForecast).not.toHaveBeenCalled();
  });
});
