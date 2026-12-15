import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import WeatherDayChart from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/WeatherDayChart';
import { t } from '../../../../../../src/i18n/core/t';
import {
  buildAgronomicForecastDay,
  buildWeatherForecast
} from '../../../../../fixtures/weather/buildWeather';

const DAYS = buildWeatherForecast().days;

describe('WeatherDayChart', () => {
  it('muestra la leyenda con ambas series activas', () => {
    render(<WeatherDayChart days={DAYS} />);

    expect(
      screen.getByRole('button', { name: /temperatura/i })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: /precipitación/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('oculta la temperatura al pulsar su leyenda y conserva la precipitación', async () => {
    const { container } = render(<WeatherDayChart days={DAYS} />);

    expect(
      container.querySelectorAll('.weather-day-chart__temp-dot').length
    ).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole('button', { name: /temperatura/i }));

    expect(
      screen.getByRole('button', { name: /temperatura/i })
    ).toHaveAttribute('aria-pressed', 'false');
    expect(
      container.querySelectorAll('.weather-day-chart__temp-dot')
    ).toHaveLength(0);
    expect(
      container.querySelectorAll('.weather-day-chart__precip-bar').length
    ).toBeGreaterThan(0);
  });

  it('ofrece en la leyenda solo las variables trazables, todas desactivadas al inicio', () => {
    render(
      <WeatherDayChart
        days={DAYS}
        seriesVariables={['et0', 'soilTemperature', 'wind']}
      />
    );

    const legend = screen.getByRole('group', {
      name: t('weather.chart.legend_label')
    });
    const toggles = within(legend).getAllByRole('button');

    expect(toggles.map((toggle) => toggle.textContent)).toEqual([
      t('weather.chart.temperature_series'),
      t('weather.chart.precipitation_series'),
      `${t('weather.variables.et0')} (${t('weather.units.et0')})`,
      `${t('weather.variables.wind')} (${t('weather.units.wind')})`
    ]);
    expect(toggles[2]).toHaveAttribute('aria-pressed', 'false');
    expect(toggles[3]).toHaveAttribute('aria-pressed', 'false');
  });

  it('no ofrece en la leyenda variables no graficables como temperatura del suelo u horas de precipitación', () => {
    render(
      <WeatherDayChart
        days={DAYS}
        seriesVariables={['soilTemperature', 'precipitationHours']}
      />
    );

    const legend = screen.getByRole('group', {
      name: t('weather.chart.legend_label')
    });
    expect(within(legend).getAllByRole('button')).toHaveLength(2);
  });

  it('traza la variable agronómica al activarla en la leyenda', async () => {
    const user = userEvent.setup();
    const days = [
      buildAgronomicForecastDay({ date: '2026-11-20', et0: 2.1 }),
      buildAgronomicForecastDay({ date: '2026-11-21', et0: 3.5 })
    ];

    const { container } = render(
      <WeatherDayChart days={days} seriesVariables={['et0']} />
    );

    await user.click(
      screen.getByRole('button', {
        name: `${t('weather.variables.et0')} (${t('weather.units.et0')})`
      })
    );

    expect(
      container.querySelector('.weather-day-chart__agronomic-line')
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll('.weather-day-chart__agronomic-dot')
    ).toHaveLength(2);
    expect(
      container.querySelectorAll('.weather-day-chart__axis--agronomic').length
    ).toBeGreaterThan(0);
  });

  it('traza varias variables agronómicas a la vez, cada una con su color y su eje', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <WeatherDayChart
        days={[buildAgronomicForecastDay()]}
        seriesVariables={['et0', 'wind']}
      />
    );
    const et0 = screen.getByRole('button', {
      name: `${t('weather.variables.et0')} (${t('weather.units.et0')})`
    });
    const wind = screen.getByRole('button', {
      name: `${t('weather.variables.wind')} (${t('weather.units.wind')})`
    });

    await user.click(et0);
    await user.click(wind);

    expect(et0).toHaveAttribute('aria-pressed', 'true');
    expect(wind).toHaveAttribute('aria-pressed', 'true');
    const plotted = container.querySelectorAll('[data-series]');
    expect(
      Array.from(plotted, (series) => series.getAttribute('data-series'))
    ).toEqual(['et0', 'wind']);
    expect(plotted[0]).toHaveClass('weather-day-chart__series--et0');
    expect(plotted[1]).toHaveClass('weather-day-chart__series--wind');
    const axisPositions = Array.from(plotted, (series) =>
      series
        .querySelector('.weather-day-chart__axis--agronomic')
        ?.getAttribute('x')
    );
    expect(new Set(axisPositions).size).toBe(2);
  });

  it('oculta la variable agronómica al volver a pulsarla', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <WeatherDayChart
        days={[buildAgronomicForecastDay()]}
        seriesVariables={['et0']}
      />
    );
    const et0 = screen.getByRole('button', {
      name: `${t('weather.variables.et0')} (${t('weather.units.et0')})`
    });

    await user.click(et0);
    await user.click(et0);

    expect(et0).toHaveAttribute('aria-pressed', 'false');
    expect(
      container.querySelector('.weather-day-chart__agronomic-line')
    ).not.toBeInTheDocument();
  });
});
