import { QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import WeatherHistoryView from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/WeatherHistoryView';
import type { WeatherDisplayMode } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useWeatherViewState';
import { getWeatherHistory } from '../../../../../../src/services/weather.service';
import type {
  WeatherHistoryRange,
  WeatherVariable
} from '../../../../../../src/types/Weather/Weather';
import { buildWeatherHistory } from '../../../../../fixtures/weather/buildWeather';
import { createTestQueryClient } from '../../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../../src/services/weather.service', () => ({
  getWeatherHistory: vi.fn()
}));

const mockedGetWeatherHistory = vi.mocked(getWeatherHistory);
const COORDINATES = { latitude: 40.4168, longitude: -3.7038 };

function Harness({
  initialVariables = ['et0', 'relativeHumidity', 'wind'],
  onToggleVariable
}: {
  readonly initialVariables?: readonly WeatherVariable[];
  readonly onToggleVariable?: (v: WeatherVariable) => void;
} = {}) {
  const [range, setRange] = useState<WeatherHistoryRange>({
    from: '2026-10-01',
    to: '2026-10-05'
  });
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
    <WeatherHistoryView
      coordinates={COORDINATES}
      active
      range={range}
      onRangeChange={setRange}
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

describe('WeatherHistoryView', () => {
  it('solicita las variables curadas por defecto al cargar', async () => {
    mockedGetWeatherHistory.mockResolvedValue(buildWeatherHistory());

    renderView();

    await waitFor(() => {
      expect(mockedGetWeatherHistory).toHaveBeenCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        from: '2026-10-01',
        to: '2026-10-05',
        variables: ['et0', 'relativeHumidity', 'wind']
      });
    });
  });

  it('muestra solo las variables aplicables al histórico en el selector', async () => {
    mockedGetWeatherHistory.mockResolvedValue(buildWeatherHistory());

    renderView();

    await screen.findByRole('table', { name: /clima por día/i });

    const group = screen.getByRole('group', { name: /variables agronómicas/i });
    const checkboxes = within(group).getAllByRole('checkbox');

    expect(checkboxes).toHaveLength(11);
    expect(
      within(group).queryByRole('checkbox', {
        name: /probabilidad de precipitación/i
      })
    ).not.toBeInTheDocument();
    expect(
      within(group).queryByRole('checkbox', {
        name: /mojadura foliar/i
      })
    ).not.toBeInTheDocument();
  });

  it('en el gráfico oculta los chips y ofrece en la leyenda solo series del histórico', async () => {
    mockedGetWeatherHistory.mockResolvedValue(buildWeatherHistory());

    renderView();

    await screen.findByRole('table', { name: /clima por día/i });
    await userEvent.click(screen.getByRole('radio', { name: /gráfico/i }));

    expect(
      screen.queryByRole('group', { name: /variables agronómicas/i })
    ).not.toBeInTheDocument();
    const legend = await screen.findByRole('group', {
      name: /series de la gráfica/i
    });
    expect(
      within(legend).queryByRole('button', { name: /mojadura foliar/i })
    ).not.toBeInTheDocument();
    expect(
      within(legend).getByRole('button', { name: /viento/i })
    ).toBeInTheDocument();
  });

  it('etiqueta los tramos sin registro como sin datos', async () => {
    mockedGetWeatherHistory.mockResolvedValue(buildWeatherHistory());

    renderView();

    await screen.findByRole('table', { name: /clima por día/i });
    expect(await screen.findByText(/sin datos/i)).toBeInTheDocument();
  });

  it('re-consulta con variables cuando se modifica el rango válido', async () => {
    mockedGetWeatherHistory.mockResolvedValue(buildWeatherHistory());

    renderView();

    await screen.findByRole('table', { name: /clima por día/i });

    const fromField = screen.getByLabelText(/desde/i);
    fireEvent.change(fromField, { target: { value: '2026-10-02' } });

    await waitFor(() => {
      expect(mockedGetWeatherHistory).toHaveBeenLastCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        from: '2026-10-02',
        to: '2026-10-05',
        variables: ['et0', 'relativeHumidity', 'wind']
      });
    });
  });

  it('re-consulta cuando se activa una variable adicional en el histórico', async () => {
    const user = userEvent.setup();
    mockedGetWeatherHistory.mockResolvedValue(buildWeatherHistory());

    renderView();

    await screen.findByRole('table', { name: /clima por día/i });

    const group = screen.getByRole('group', { name: /variables agronómicas/i });
    const vpdCheckbox = within(group).getByRole('checkbox', {
      name: /déficit de presión/i
    });

    await user.click(vpdCheckbox);

    await waitFor(() => {
      expect(mockedGetWeatherHistory).toHaveBeenLastCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        from: '2026-10-01',
        to: '2026-10-05',
        variables: ['et0', 'vpd', 'relativeHumidity', 'wind']
      });
    });
  });

  it('bloquea un rango inválido con mensaje sin consultar', async () => {
    mockedGetWeatherHistory.mockResolvedValue(buildWeatherHistory());

    renderView();

    await screen.findByRole('table', { name: /clima por día/i });
    expect(mockedGetWeatherHistory).toHaveBeenCalledTimes(1);

    const toField = screen.getByLabelText(/hasta/i);
    fireEvent.change(toField, { target: { value: '2099-12-31' } });

    expect(await screen.findByRole('alert')).toHaveTextContent(/futura/i);

    await waitFor(() => {
      const futureCall = mockedGetWeatherHistory.mock.calls.some(
        ([params]) => params.to === '2099-12-31'
      );
      expect(futureCall).toBe(false);
    });
  });
});
