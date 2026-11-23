import { describe, expect, it } from 'vitest';

import { getWeatherVariableMeta } from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/weatherVariables';
import {
  applicableVariables,
  type WeatherVariable
} from '../../../../../../src/types/Weather/Weather';
import {
  buildAgronomicHistoryDay,
  buildHistoryDay
} from '../../../../../fixtures/weather/buildWeather';

describe('weatherVariables history applicability and accessors', () => {
  it('excludes forecast-only variables from history applicable list', () => {
    const historyVariables = applicableVariables('history');

    expect(historyVariables).not.toContain('precipitationProbability');
    expect(historyVariables).not.toContain('leafWetness');
    expect(historyVariables).toHaveLength(11);
  });

  it.each([
    ['et0' as WeatherVariable, 3.4],
    ['vpd' as WeatherVariable, 1.42],
    ['relativeHumidity' as WeatherVariable, 56],
    ['wind' as WeatherVariable, 12.2],
    ['solarRadiation' as WeatherVariable, 18.2]
  ])(
    'extracts numeric chart value from history day for %s',
    (id, expectedValue) => {
      const meta = getWeatherVariableMeta(id);
      const day = buildAgronomicHistoryDay();

      expect(meta.chartValue?.(day)).toBe(expectedValue);
    }
  );

  it.each([
    'et0' as WeatherVariable,
    'vpd' as WeatherVariable,
    'relativeHumidity' as WeatherVariable,
    'wind' as WeatherVariable,
    'solarRadiation' as WeatherVariable
  ])('returns undefined when history day lacks variable data for %s', (id) => {
    const meta = getWeatherVariableMeta(id);
    const day = buildHistoryDay();

    expect(meta.chartValue?.(day)).toBeUndefined();
  });
});
