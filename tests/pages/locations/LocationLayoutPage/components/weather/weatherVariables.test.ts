import { describe, expect, it } from 'vitest';

import {
  WEATHER_VARIABLE_CATALOG,
  getWeatherVariableMeta
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/weatherVariables';
import {
  WEATHER_VARIABLES,
  type WeatherVariable
} from '../../../../../../src/types/Weather/Weather';
import {
  buildAgronomicForecastDay,
  buildForecastDay
} from '../../../../../fixtures/weather/buildWeather';

describe('weatherVariables presentation catalog', () => {
  it('covers all 13 contract variables in contract order', () => {
    const catalogIds = WEATHER_VARIABLE_CATALOG.map((meta) => meta.id);

    expect(catalogIds).toEqual(WEATHER_VARIABLES);
  });

  it.each([
    ['et0', 'weather.variables.et0', 'weather.units.et0', 'scalar', true],
    ['vpd', 'weather.variables.vpd', 'weather.units.vpd', 'vpd', true],
    [
      'soilTemperature',
      'weather.variables.soilTemperature',
      'weather.units.soilTemperature',
      'soil',
      false
    ],
    [
      'soilMoisture',
      'weather.variables.soilMoisture',
      'weather.units.soilMoisture',
      'soil',
      false
    ],
    [
      'photoperiod',
      'weather.variables.photoperiod',
      'weather.units.photoperiod',
      'photoperiod',
      false
    ],
    [
      'relativeHumidity',
      'weather.variables.relativeHumidity',
      'weather.units.relativeHumidity',
      'minMaxMean',
      true
    ],
    [
      'precipitationProbability',
      'weather.variables.precipitationProbability',
      'weather.units.precipitationProbability',
      'minMaxMean',
      true
    ],
    [
      'precipitationHours',
      'weather.variables.precipitationHours',
      'weather.units.precipitationHours',
      'scalar',
      false
    ],
    ['wind', 'weather.variables.wind', 'weather.units.wind', 'wind', true],
    [
      'solarRadiation',
      'weather.variables.solarRadiation',
      'weather.units.solarRadiation',
      'scalar',
      true
    ],
    [
      'weatherCode',
      'weather.variables.weatherCode',
      'weather.units.weatherCode',
      'weatherCode',
      false
    ],
    [
      'leafWetness',
      'weather.variables.leafWetness',
      'weather.units.leafWetness',
      'scalar',
      true
    ],
    ['moon', 'weather.variables.moon', 'weather.units.moon', 'moon', false]
  ] as const)(
    'configures metadata for %s with expected keys and form',
    (
      id,
      expectedLabelKey,
      expectedUnitKey,
      expectedForm,
      expectedChartable
    ) => {
      const meta = getWeatherVariableMeta(id);

      expect(meta.id).toBe(id);
      expect(meta.labelKey).toBe(expectedLabelKey);
      expect(meta.unitKey).toBe(expectedUnitKey);
      expect(meta.form).toBe(expectedForm);
      expect(meta.chartable).toBe(expectedChartable);
    }
  );

  it.each([
    ['et0' as WeatherVariable, 2.8],
    ['vpd' as WeatherVariable, 1.15],
    ['relativeHumidity' as WeatherVariable, 63.5],
    ['precipitationProbability' as WeatherVariable, 40],
    ['wind' as WeatherVariable, 18.5],
    ['solarRadiation' as WeatherVariable, 14.8],
    ['leafWetness' as WeatherVariable, 22]
  ])('extracts expected numeric chart value for %s', (id, expectedValue) => {
    const meta = getWeatherVariableMeta(id);
    const day = buildAgronomicForecastDay();

    expect(meta.chartValue?.(day)).toBe(expectedValue);
  });

  it.each([
    'et0' as WeatherVariable,
    'vpd' as WeatherVariable,
    'relativeHumidity' as WeatherVariable,
    'precipitationProbability' as WeatherVariable,
    'wind' as WeatherVariable,
    'solarRadiation' as WeatherVariable,
    'leafWetness' as WeatherVariable
  ])('returns undefined chart value when day lacks data for %s', (id) => {
    const meta = getWeatherVariableMeta(id);
    const day = buildForecastDay();

    expect(meta.chartValue?.(day)).toBeUndefined();
  });
});
