import { describe, expect, it } from 'vitest';

import { normalizeAnomalyApiErrors } from '../../../../../src/pages/anomalies/components/AnomalyForm/utils/anomalyApiErrors';

describe('normalizeAnomalyApiErrors', () => {
  it.each([
    ['riskSeason', 'riskSeason', 'Temporada inválida'],
    ['riskSeason.months', 'riskSeasonMonths', 'Meses inválidos'],
    ['riskSeason.months.2', 'riskSeasonMonths', 'Mes fuera de rango'],
    [
      'riskSeason.meanTemperature',
      'riskSeasonMeanTemperature',
      'Banda requerida'
    ],
    [
      'riskSeason.meanTemperature.min',
      'riskSeasonTempMin',
      'Temperatura mínima inválida'
    ],
    [
      'riskSeason.meanTemperature.max',
      'riskSeasonTempMax',
      'Temperatura máxima inválida'
    ],
    ['riskSeason.sources', 'riskSeasonSources', 'Fuente inválida'],
    ['infectionCriteria', 'infectionCriteria', 'Criterios no permitidos'],
    [
      'infectionCriteria.consecutiveDays',
      'infectionConsecutiveDays',
      'Días fuera de rango'
    ],
    [
      'infectionCriteria.minimumTemperature',
      'infectionMinTemp',
      'Temperatura mínima inválida'
    ],
    [
      'infectionCriteria.meanTemperature',
      'infectionMeanTemperature',
      'Banda de temperatura media inválida'
    ],
    [
      'infectionCriteria.meanTemperature.min',
      'infectionMeanTempMin',
      'Temperatura media mínima inválida'
    ],
    [
      'infectionCriteria.meanTemperature.max',
      'infectionMeanTempMax',
      'Temperatura media máxima inválida'
    ],
    [
      'infectionCriteria.humidHours',
      'infectionHumidHours',
      'Horas de humedad inválidas'
    ],
    [
      'infectionCriteria.minimumPrecipitation',
      'infectionMinPrecipitation',
      'Precipitación inválida'
    ],
    ['infectionCriteria.sources', 'infectionSources', 'Fuente inválida']
  ])(
    'maps backend error path %s to form field %s',
    (errorPath, expectedField, message) => {
      const { fieldErrors, unmappedErrors } = normalizeAnomalyApiErrors({
        [errorPath]: message
      });

      expect(fieldErrors[expectedField]).toBe(message);
      expect(unmappedErrors).toHaveLength(0);
    }
  );

  it('collects unknown error paths into unmappedErrors', () => {
    const { fieldErrors, unmappedErrors } = normalizeAnomalyApiErrors({
      'unknown.nested.field': 'Algo fue mal en el servidor'
    });

    expect(fieldErrors).toEqual({});
    expect(unmappedErrors).toEqual(['Algo fue mal en el servidor']);
  });
});
