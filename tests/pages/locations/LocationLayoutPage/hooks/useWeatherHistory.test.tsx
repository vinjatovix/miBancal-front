import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useWeatherHistory } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useWeatherHistory';
import { getWeatherHistory } from '../../../../../src/services/weather.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import type { WeatherVariable } from '../../../../../src/types/Weather/Weather';
import { buildWeatherHistory } from '../../../../fixtures/weather/buildWeather';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/weather.service', () => ({
  getWeatherHistory: vi.fn()
}));

const mockedGetWeatherHistory = vi.mocked(getWeatherHistory);

const COORDINATES = { latitude: 40.4168, longitude: -3.7038 };
const RANGE = { from: '2026-10-01', to: '2026-10-05' };

interface Options {
  readonly coordinates?: typeof COORDINATES | null;
  readonly range?: typeof RANGE;
  readonly active?: boolean;
  readonly variables?: readonly WeatherVariable[];
}

function renderHistory({
  coordinates = COORDINATES,
  range = RANGE,
  active = true,
  variables
}: Options = {}) {
  const queryClient = createTestQueryClient();
  return renderHook(
    (props: { variables?: readonly WeatherVariable[] } = { variables }) =>
      useWeatherHistory({
        coordinates,
        range,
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

describe('useWeatherHistory', () => {
  it('obtiene el histórico con tramos uncovered', async () => {
    const response = buildWeatherHistory();
    mockedGetWeatherHistory.mockResolvedValue(response);

    const { result } = renderHistory();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedGetWeatherHistory).toHaveBeenCalledWith({
      latitude: 40.4168,
      longitude: -3.7038,
      from: '2026-10-01',
      to: '2026-10-05',
      variables: undefined
    });
    expect(result.current.data?.uncovered.length).toBeGreaterThan(0);
  });

  it('pasa las variables agronómicas al servicio', async () => {
    const response = buildWeatherHistory();
    mockedGetWeatherHistory.mockResolvedValue(response);

    const { result } = renderHistory({
      variables: ['et0', 'relativeHumidity']
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockedGetWeatherHistory).toHaveBeenCalledWith({
      latitude: 40.4168,
      longitude: -3.7038,
      from: '2026-10-01',
      to: '2026-10-05',
      variables: ['et0', 'relativeHumidity']
    });
  });

  it('vuelve a consultar cuando cambia la selección de variables', async () => {
    const response = buildWeatherHistory();
    mockedGetWeatherHistory.mockResolvedValue(response);

    const hook = renderHistory({ variables: ['et0'] });

    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));

    hook.rerender({ variables: ['et0', 'wind'] });

    await waitFor(() =>
      expect(mockedGetWeatherHistory).toHaveBeenCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        from: '2026-10-01',
        to: '2026-10-05',
        variables: ['et0', 'wind']
      })
    );
  });

  it('expone el error cuando el servicio falla', async () => {
    mockedGetWeatherHistory.mockRejectedValue(new ApiError('boom', 500));

    const { result } = renderHistory();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiError);
  });

  it('no consulta sin coordenadas', () => {
    renderHistory({ coordinates: null });

    expect(mockedGetWeatherHistory).not.toHaveBeenCalled();
  });

  it('no consulta si el rango es inválido', () => {
    renderHistory({ range: { from: '2026-10-10', to: '2026-10-01' } });

    expect(mockedGetWeatherHistory).not.toHaveBeenCalled();
  });
});
