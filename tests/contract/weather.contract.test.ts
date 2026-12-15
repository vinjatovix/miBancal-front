import { describe, expect, it } from 'vitest';

import {
  buildAgronomicForecastDay,
  buildAgronomicHistoryDay,
  buildForecastDay,
  buildHistoryDay,
  buildWeatherForecast,
  buildWeatherHistory
} from '../fixtures/weather/buildWeather';
import { validateSchema } from './openApiContract';

describe('Weather OpenAPI Contract Validation', () => {
  it('validates standard forecast fixture without agronomic variables', () => {
    const forecast = buildWeatherForecast();

    const violations = validateSchema('WeatherForecastResponse', forecast);

    expect(violations).toEqual([]);
  });

  it('validates forecast fixture with complete agronomic variables', () => {
    const forecast = buildWeatherForecast({
      days: [buildAgronomicForecastDay(), buildForecastDay()]
    });

    const violations = validateSchema('WeatherForecastResponse', forecast);

    expect(violations).toEqual([]);
  });

  it('validates standalone WeatherForecastDay fixture with all agronomic variables', () => {
    const day = buildAgronomicForecastDay();

    const violations = validateSchema('WeatherForecastDay', day);

    expect(violations).toEqual([]);
  });

  it('validates standard history fixture without agronomic variables', () => {
    const history = buildWeatherHistory();

    const violations = validateSchema('WeatherHistoryResponse', history);

    expect(violations).toEqual([]);
  });

  it('validates history fixture with complete agronomic variables', () => {
    const history = buildWeatherHistory({
      days: [buildAgronomicHistoryDay(), buildHistoryDay()]
    });

    const violations = validateSchema('WeatherHistoryResponse', history);

    expect(violations).toEqual([]);
  });

  it('validates standalone WeatherHistoryDay fixture with all agronomic variables', () => {
    const day = buildAgronomicHistoryDay();

    const violations = validateSchema('WeatherHistoryDay', day);

    expect(violations).toEqual([]);
  });
});
