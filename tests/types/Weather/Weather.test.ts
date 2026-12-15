import { describe, expect, it } from 'vitest';
import {
  applicableVariables,
  isApplicable,
  WEATHER_VARIABLE_APPLICABILITY,
  WEATHER_VARIABLES,
  type WeatherEndpoint,
  type WeatherVariable
} from '../../../src/types/Weather/Weather';

describe('Weather types and applicability helpers', () => {
  it('contains all 13 contract variables in contract order', () => {
    const expectedVariables: readonly WeatherVariable[] = [
      'et0',
      'vpd',
      'soilTemperature',
      'soilMoisture',
      'photoperiod',
      'relativeHumidity',
      'precipitationProbability',
      'precipitationHours',
      'wind',
      'solarRadiation',
      'weatherCode',
      'leafWetness',
      'moon'
    ];

    expect(WEATHER_VARIABLES).toEqual(expectedVariables);
  });

  it.each([
    ['precipitationProbability' as const, 'forecast' as const],
    ['leafWetness' as const, 'forecast' as const]
  ])(
    'marks forecast-only variable %s as forecast in applicability mapping',
    (variable, expectedApplicability) => {
      expect(WEATHER_VARIABLE_APPLICABILITY[variable]).toBe(
        expectedApplicability
      );
    }
  );

  it.each([
    'et0' as const,
    'vpd' as const,
    'soilTemperature' as const,
    'soilMoisture' as const,
    'photoperiod' as const,
    'relativeHumidity' as const,
    'precipitationHours' as const,
    'wind' as const,
    'solarRadiation' as const,
    'weatherCode' as const,
    'moon' as const
  ])(
    'marks shared variable %s as both in applicability mapping',
    (variable) => {
      expect(WEATHER_VARIABLE_APPLICABILITY[variable]).toBe('both');
    }
  );

  it.each([
    ['et0' as const, 'forecast' as const, true],
    ['et0' as const, 'history' as const, true],
    ['precipitationProbability' as const, 'forecast' as const, true],
    ['precipitationProbability' as const, 'history' as const, false],
    ['leafWetness' as const, 'forecast' as const, true],
    ['leafWetness' as const, 'history' as const, false],
    ['moon' as const, 'forecast' as const, true],
    ['moon' as const, 'history' as const, true]
  ])(
    'determines applicability correctly for %s on %s',
    (
      variable: WeatherVariable,
      endpoint: WeatherEndpoint,
      expected: boolean
    ) => {
      const result = isApplicable(variable, endpoint);

      expect(result).toBe(expected);
    }
  );

  it('includes all 13 variables when applicable to forecast', () => {
    const result = applicableVariables('forecast');

    expect(result).toEqual(WEATHER_VARIABLES);
  });

  it('excludes forecast-only variables when applicable to history', () => {
    const result = applicableVariables('history');

    expect(result).not.toContain('precipitationProbability');
    expect(result).not.toContain('leafWetness');
    expect(result).toHaveLength(11);
  });
});
