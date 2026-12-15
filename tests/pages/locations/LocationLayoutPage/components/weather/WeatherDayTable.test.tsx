import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import WeatherDayTable from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/WeatherDayTable';
import { t } from '../../../../../../src/i18n/core/t';
import {
  buildAgronomicForecastDay,
  buildAgronomicHistoryDay,
  buildForecastDay
} from '../../../../../fixtures/weather/buildWeather';

describe('WeatherDayTable', () => {
  it('renders standard five columns when activeVariables is omitted', () => {
    const days = [buildForecastDay()];

    render(<WeatherDayTable days={days} />);

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(5);
    expect(headers[0]).toHaveTextContent(t('weather.table.date'));
    expect(headers[1]).toHaveTextContent(t('weather.table.min'));
    expect(headers[2]).toHaveTextContent(t('weather.table.max'));
    expect(headers[3]).toHaveTextContent(t('weather.table.mean'));
    expect(headers[4]).toHaveTextContent(t('weather.table.precipitation'));
  });

  it('renders standard five columns when activeVariables is empty', () => {
    const days = [buildForecastDay()];

    render(<WeatherDayTable days={days} activeVariables={[]} />);

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(5);
  });

  it('renders additional column headers with label and unit for active variables', () => {
    const days = [buildForecastDay()];

    render(
      <WeatherDayTable
        days={days}
        activeVariables={['et0', 'relativeHumidity']}
      />
    );

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(7);
    expect(headers[5]).toHaveTextContent(
      `${t('weather.variables.et0')} (${t('weather.units.et0')})`
    );
    expect(headers[6]).toHaveTextContent(
      `${t('weather.variables.relativeHumidity')} (${t('weather.units.relativeHumidity')})`
    );
  });

  it('renders formatted values in cells when day has scalar variable data', () => {
    const days = [buildAgronomicForecastDay()];

    render(
      <WeatherDayTable
        days={days}
        activeVariables={['et0', 'vpd', 'relativeHumidity']}
      />
    );

    expect(screen.getByText('2,8 mm')).toBeInTheDocument();
    expect(screen.getByText('1,2 kPa')).toBeInTheDocument();
    expect(screen.getByText('45–82 % (media 63,5 %)')).toBeInTheDocument();
  });

  it('renders soil layer breakdowns with depths and values', () => {
    const days = [buildAgronomicForecastDay()];

    render(
      <WeatherDayTable
        days={days}
        activeVariables={['soilTemperature', 'soilMoisture']}
      />
    );

    expect(screen.getByText('0 cm: 14,2 °C')).toBeInTheDocument();
    expect(screen.getByText('6 cm: 13,8 °C')).toBeInTheDocument();
    expect(screen.getByText('0–7 cm: 0,2 m³/m³')).toBeInTheDocument();
  });

  it('renders band soil layers in history days without breaking layout', () => {
    const days = [buildAgronomicHistoryDay()];

    render(
      <WeatherDayTable days={days} activeVariables={['soilTemperature']} />
    );

    expect(screen.getByText('0–7 cm: 0,2 °C')).toBeInTheDocument();
  });

  it('renders compound variable breakdowns for photoperiod, wind and moon', () => {
    const days = [buildAgronomicForecastDay()];

    render(
      <WeatherDayTable
        days={days}
        activeVariables={['photoperiod', 'wind', 'moon']}
      />
    );

    expect(screen.getByText('10 h de luz')).toBeInTheDocument();
    expect(screen.getByText(/Orto: 07:45 · Ocaso: 17:45/i)).toBeInTheDocument();
    expect(screen.getByText('18,5 km/h (racha 32,1 km/h)')).toBeInTheDocument();
    expect(screen.getByText('Creciente gibosa')).toBeInTheDocument();
    expect(
      screen.getByText(/Salida: 15:20 · Puesta: 04:10/i)
    ).toBeInTheDocument();
  });

  it('renders localized WMO weather code description', () => {
    const days = [buildAgronomicForecastDay({ weatherCode: 3 })];

    render(<WeatherDayTable days={days} activeVariables={['weatherCode']} />);

    expect(screen.getByText('Nublado')).toBeInTheDocument();
  });

  it('renders accessible unavailable placeholder when day lacks variable data', () => {
    const days = [buildForecastDay()];

    render(<WeatherDayTable days={days} activeVariables={['et0']} />);

    const cells = screen.getAllByRole('cell');
    const et0Cell = cells[4];
    expect(within(et0Cell).getByText('—')).toBeInTheDocument();
    expect(
      within(et0Cell).getByText(t('weather.table.unavailable'))
    ).toBeInTheDocument();
  });
});
