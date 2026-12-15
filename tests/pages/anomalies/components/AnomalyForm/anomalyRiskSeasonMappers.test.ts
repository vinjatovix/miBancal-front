import { describe, expect, it } from 'vitest';

import {
  anomalySeasonToFormState,
  changedInfectionCriteria,
  changedRiskSeason,
  formStateToInfectionCriteria,
  formStateToRiskSeason,
  initialSeasonFormState
} from '../../../../../src/pages/anomalies/components/AnomalyForm/utils/anomalyRiskSeasonMappers';
import { initialAnomalyFormState } from '../../../../../src/pages/anomalies/components/AnomalyForm/utils/anomalyFormMappers';
import { buildMildiuDeLaVid } from '../../../../fixtures/anomalies/anomaliesFixture';

describe('anomalyRiskSeasonMappers', () => {
  it('returns default initial season state with checkboxes unchecked', () => {
    const state = initialSeasonFormState();

    expect(state.hasRiskSeason).toBe(false);
    expect(state.riskSeasonMonths).toEqual([]);
    expect(state.hasInfectionCriteria).toBe(false);
    expect(state.infectionConsecutiveDays).toBe('1');
  });

  it('hydrates form state from anomaly with risk season and infection criteria', () => {
    const anomaly = buildMildiuDeLaVid();

    const state = anomalySeasonToFormState(anomaly);

    expect(state.hasRiskSeason).toBe(true);
    expect(state.riskSeasonMonths).toEqual([4, 5, 6, 7]);
    expect(state.riskSeasonTempMin).toBe('10');
    expect(state.riskSeasonApproximate).toBe(true);
    expect(state.hasInfectionCriteria).toBe(true);
    expect(state.infectionConsecutiveDays).toBe('1');
    expect(state.infectionMinPrecipitation).toBe('10');
  });

  it('builds RiskSeason domain object from active form state', () => {
    const base = initialAnomalyFormState();
    const state = {
      ...base,
      category: 'pest' as const,
      hasRiskSeason: true,
      riskSeasonMonths: [5, 6, 7],
      riskSeasonTempMin: '15',
      riskSeasonTempMax: '35',
      riskSeasonApproximate: false,
      riskSeasonSources: 'Fuente 1'
    };

    const riskSeason = formStateToRiskSeason(state);

    expect(riskSeason).toEqual({
      months: [5, 6, 7],
      meanTemperature: { min: 15, max: 35 },
      sources: ['Fuente 1']
    });
  });

  it('omits RiskSeason if category is disorder even when checkbox is checked', () => {
    const base = initialAnomalyFormState();
    const state = {
      ...base,
      category: 'disorder' as const,
      hasRiskSeason: true,
      riskSeasonMonths: [5, 6]
    };

    const riskSeason = formStateToRiskSeason(state);

    expect(riskSeason).toBeUndefined();
  });

  it('builds InfectionCriteria domain object from active form state', () => {
    const base = initialAnomalyFormState();
    const state = {
      ...base,
      category: 'disease' as const,
      hasRiskSeason: true,
      hasInfectionCriteria: true,
      infectionConsecutiveDays: '2',
      infectionMinTemp: '12',
      infectionHumidHours: '8',
      infectionApproximate: true
    };

    const criteria = formStateToInfectionCriteria(state);

    expect(criteria).toEqual({
      consecutiveDays: 2,
      minimumTemperature: 12,
      humidHours: 8,
      approximate: true
    });
  });

  it('generates riskSeason: null when season was unselected in edit', () => {
    const initial = {
      ...initialAnomalyFormState(),
      hasRiskSeason: true,
      riskSeasonMonths: [5, 6]
    };
    const current = {
      ...initial,
      hasRiskSeason: false
    };

    const patch = changedRiskSeason(current, initial);

    expect(patch).toEqual({ riskSeason: null });
  });

  it('generates infectionCriteria: null when criteria was unselected in edit', () => {
    const initial = {
      ...initialAnomalyFormState(),
      hasRiskSeason: true,
      hasInfectionCriteria: true,
      infectionConsecutiveDays: '1'
    };
    const current = {
      ...initial,
      hasInfectionCriteria: false
    };

    const patch = changedInfectionCriteria(current, initial);

    expect(patch).toEqual({ infectionCriteria: null });
  });

  it('generates humidHours: null when humid hours is emptied while keeping precipitation', () => {
    const initial = {
      ...initialAnomalyFormState(),
      category: 'disease' as const,
      hasRiskSeason: true,
      hasInfectionCriteria: true,
      infectionConsecutiveDays: '1',
      infectionHumidHours: '12',
      infectionMinPrecipitation: '10'
    };
    const current = {
      ...initial,
      infectionHumidHours: ''
    };

    const patch = changedInfectionCriteria(current, initial);

    expect(patch.infectionCriteria).toEqual(
      expect.objectContaining({
        humidHours: null,
        minimumPrecipitation: 10
      })
    );
  });

  it('generates riskSeason: null and infectionCriteria: null when category is changed from disease to disorder', () => {
    const initial = {
      ...initialAnomalyFormState(),
      category: 'disease' as const,
      hasRiskSeason: true,
      riskSeasonMonths: [5, 6],
      hasInfectionCriteria: true,
      infectionConsecutiveDays: '1'
    };
    const current = {
      ...initial,
      category: 'disorder' as const
    };

    const seasonPatch = changedRiskSeason(current, initial);
    const criteriaPatch = changedInfectionCriteria(current, initial);

    expect(seasonPatch).toEqual({ riskSeason: null });
    expect(criteriaPatch).toEqual({ infectionCriteria: null });
  });

  it('generates infectionCriteria: null when category is changed from disease to pest', () => {
    const initial = {
      ...initialAnomalyFormState(),
      category: 'disease' as const,
      hasRiskSeason: true,
      riskSeasonMonths: [5, 6],
      hasInfectionCriteria: true,
      infectionConsecutiveDays: '1'
    };
    const current = {
      ...initial,
      category: 'pest' as const
    };

    const criteriaPatch = changedInfectionCriteria(current, initial);

    expect(criteriaPatch).toEqual({ infectionCriteria: null });
  });

  it('generates infectionCriteria: null when risk season is unselected on a disease with criteria', () => {
    const initial = {
      ...initialAnomalyFormState(),
      category: 'disease' as const,
      hasRiskSeason: true,
      riskSeasonMonths: [5, 6],
      hasInfectionCriteria: true,
      infectionConsecutiveDays: '1'
    };
    const current = {
      ...initial,
      hasRiskSeason: false
    };

    const criteriaPatch = changedInfectionCriteria(current, initial);

    expect(criteriaPatch).toEqual({ infectionCriteria: null });
  });
});
