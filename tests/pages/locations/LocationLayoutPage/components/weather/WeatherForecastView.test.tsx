import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import WeatherForecastView from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/WeatherForecastView';
import type { WeatherDisplayMode } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useWeatherViewState';
import { getWeatherForecast } from '../../../../../../src/services/weather.service';
import { ApiError } from '../../../../../../src/shared/errors/ApiError';
import type { WeatherVariable } from '../../../../../../src/types/Weather/Weather';
import {
  buildForecastDay,
  buildWeatherForecast
} from '../../../../../fixtures/weather/buildWeather';
import { createTestQueryClient } from '../../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn()
}));

const mockedGetWeatherForecast = vi.mocked(getWeatherForecast);
const COORDINATES = { latitude: 40.4168, longitude: -3.7038 };

function Harness({
  initialVariables = ['et0', 'relativeHumidity', 'wind'],
  onToggleVariable
}: {
  readonly initialVariables?: readonly WeatherVariable[];
  readonly onToggleVariable?: (v: WeatherVariable) => void;
}) {
  const [days, setDays] = useState(7);
  const [displayMode, setDisplayMode] = useState<WeatherDisplayMode>('table');
  const [selectedVariables, setSelectedVariables] =
    useState<readonly WeatherVariable[]>(initialVariables);

  const handleToggle = (variable: WeatherVariable) => {
    onToggleVariable?.(variable);
    setSelectedVariables((prev) =>
      prev.includes(variable)
        ? prev.filter((v) => v !== variable)
        : [...prev, variable]
    );
  };

  return (
    <WeatherForecastView
      coordinates={COORDINATES}
      active
      days={days}
      onDaysChange={setDays}
      displayMode={displayMode}
      onDisplayModeChange={setDisplayMode}
      selectedVariables={selectedVariables}
      onToggleVariable={handleToggle}
      onClearVariables={() => setSelectedVariables([])}
      onResetDefaultVariables={() =>
        setSelectedVariables(['et0', 'relativeHumidity', 'wind'])
      }
    />
  );
}

function renderView(
  props: {
    readonly initialVariables?: readonly WeatherVariable[];
    readonly onToggleVariable?: (v: WeatherVariable) => void;
  } = {}
) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <Harness {...props} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('WeatherForecastView', () => {
  it('solicita las variables curadas por defecto al cargar', async () => {
    mockedGetWeatherForecast.mockResolvedValue(buildWeatherForecast());

    renderView();

    await waitFor(() => {
      expect(mockedGetWeatherForecast).toHaveBeenCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        days: 7,
        variables: ['et0', 'relativeHumidity', 'wind']
      });
    });
  });

  it('muestra la previsión obtenida con selector de variables y columnas activas', async () => {
    mockedGetWeatherForecast.mockResolvedValue(buildWeatherForecast());

    renderView();

    const table = await screen.findByRole('table', { name: /clima por día/i });
    expect(table).toBeInTheDocument();
    const group = screen.getByRole('group', { name: /variables agronómicas/i });
    expect(group).toBeInTheDocument();
    expect(
      within(group).getByRole('checkbox', { name: /Evapotranspiración/i })
    ).toBeInTheDocument();
    expect(
      within(table).getByRole('columnheader', { name: /Evapotranspiración/i })
    ).toBeInTheDocument();
  });

  it('muestra un estado vacío cuando no hay días', async () => {
    mockedGetWeatherForecast.mockResolvedValue(
      buildWeatherForecast({ days: [] })
    );

    renderView();

    expect(
      await screen.findByText(/no hay previsión disponible/i)
    ).toBeInTheDocument();
  });

  it('muestra el error con acción de reintentar que relanza la consulta', async () => {
    mockedGetWeatherForecast
      .mockRejectedValueOnce(new ApiError('boom', 503))
      .mockResolvedValueOnce(buildWeatherForecast());

    renderView();

    const retry = await screen.findByRole('button', { name: /reintentar/i });
    await userEvent.click(retry);

    expect(
      await screen.findByRole('table', { name: /clima por día/i })
    ).toBeInTheDocument();
    expect(mockedGetWeatherForecast).toHaveBeenCalledTimes(2);
  });

  it('recarga la previsión al cambiar el horizonte preservando las variables', async () => {
    mockedGetWeatherForecast.mockResolvedValue(buildWeatherForecast());

    renderView();

    await screen.findByRole('table', { name: /clima por día/i });

    const horizon = screen.getByRole('combobox', { name: /horizonte/i });
    await userEvent.selectOptions(horizon, '14');

    await waitFor(() => {
      expect(mockedGetWeatherForecast).toHaveBeenLastCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        days: 14,
        variables: ['et0', 'relativeHumidity', 'wind']
      });
    });
  });

  it('conmuta entre tabla y gráfico con variables activas', async () => {
    mockedGetWeatherForecast.mockResolvedValue(
      buildWeatherForecast({ days: [buildForecastDay()] })
    );

    renderView();

    await screen.findByRole('table', { name: /clima por día/i });

    const chartToggle = screen.getByRole('radio', { name: /gráfico/i });
    await userEvent.click(chartToggle);

    const chart = await screen.findByRole('img', {
      name: /gráfico del clima por día/i
    });
    expect(chart).toBeInTheDocument();
    expect(
      within(chart).queryByRole('table', { name: /clima por día/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: /clima por día/i })
    ).toBeInTheDocument();
  });

  it('en el gráfico sustituye los chips por la leyenda y pide todas las variables trazables', async () => {
    mockedGetWeatherForecast.mockResolvedValue(buildWeatherForecast());

    renderView({ initialVariables: ['et0'] });

    await screen.findByRole('table', { name: /clima por día/i });
    await userEvent.click(screen.getByRole('radio', { name: /gráfico/i }));

    expect(
      screen.queryByRole('group', { name: /variables agronómicas/i })
    ).not.toBeInTheDocument();
    const legend = await screen.findByRole('group', {
      name: /series de la gráfica/i
    });
    expect(
      within(legend).getByRole('button', { name: /viento/i })
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(mockedGetWeatherForecast).toHaveBeenLastCalledWith(
        expect.objectContaining({
          variables: expect.arrayContaining(['et0', 'wind', 'leafWetness'])
        })
      );
    });
  });

  it('re-consulta cuando se activa o desactiva una variable agronómica', async () => {
    mockedGetWeatherForecast.mockResolvedValue(buildWeatherForecast());
    const onToggle = vi.fn();

    renderView({ onToggleVariable: onToggle });

    await screen.findByRole('table', { name: /clima por día/i });

    const group = screen.getByRole('group', { name: /variables agronómicas/i });
    const et0Checkbox = within(group).getByRole('checkbox', {
      name: /Evapotranspiración/i
    });

    await userEvent.click(et0Checkbox);

    expect(onToggle).toHaveBeenCalledWith('et0');
    await waitFor(() => {
      expect(mockedGetWeatherForecast).toHaveBeenLastCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        days: 7,
        variables: ['relativeHumidity', 'wind']
      });
    });
  });
});
