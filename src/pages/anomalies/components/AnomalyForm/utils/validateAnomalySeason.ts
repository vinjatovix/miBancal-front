import { t } from '../../../../../i18n/core/t';
import type { AnomalyFormState } from '../types';

type Errors = Record<string, string>;

function parseNum(val: string): number | undefined {
  const trimmed = val.trim();
  if (trimmed === '') return undefined;
  const num = Number(trimmed);
  return Number.isNaN(num) ? undefined : num;
}

function validateRiskSeasonMeanTemp(state: AnomalyFormState, errors: Errors) {
  const min = parseNum(state.riskSeasonTempMin);
  const max = parseNum(state.riskSeasonTempMax);

  if (min === undefined && max === undefined) {
    errors.riskSeasonMeanTemperature = t(
      'anomaly.form.validation.risk_season_band_empty'
    );
    return;
  }

  if (min !== undefined && (min < -5 || min > 50)) {
    errors.riskSeasonTempMin = t(
      'anomaly.form.validation.risk_season_temp_invalid'
    );
  }

  if (max !== undefined && (max < -5 || max > 50)) {
    errors.riskSeasonTempMax = t(
      'anomaly.form.validation.risk_season_temp_invalid'
    );
  }

  if (min !== undefined && max !== undefined && min >= max) {
    errors.riskSeasonTempMax = t(
      'anomaly.form.validation.risk_season_temp_range_invalid'
    );
  }
}

function validateInfectionConsecutiveDays(
  state: AnomalyFormState,
  errors: Errors
) {
  const days = parseNum(state.infectionConsecutiveDays);
  if (days === undefined || !Number.isInteger(days) || days < 1 || days > 3) {
    errors.infectionConsecutiveDays = t(
      'anomaly.form.validation.infection_consecutive_days_invalid'
    );
  }
}

function validateInfectionThermal(state: AnomalyFormState, errors: Errors) {
  const minTemp = parseNum(state.infectionMinTemp);
  const meanMin = parseNum(state.infectionMeanTempMin);
  const meanMax = parseNum(state.infectionMeanTempMax);
  const hasThermal =
    minTemp !== undefined || meanMin !== undefined || meanMax !== undefined;

  if (!hasThermal) {
    errors.infectionThermal = t(
      'anomaly.form.validation.infection_thermal_required'
    );
    return;
  }

  if (minTemp !== undefined && (minTemp < -5 || minTemp > 50)) {
    errors.infectionMinTemp = t(
      'anomaly.form.validation.risk_season_temp_invalid'
    );
  }

  if (meanMin !== undefined && (meanMin < -5 || meanMin > 50)) {
    errors.infectionMeanTempMin = t(
      'anomaly.form.validation.risk_season_temp_invalid'
    );
  }

  if (meanMax !== undefined && (meanMax < -5 || meanMax > 50)) {
    errors.infectionMeanTempMax = t(
      'anomaly.form.validation.risk_season_temp_invalid'
    );
  }

  if (meanMin !== undefined && meanMax !== undefined && meanMin >= meanMax) {
    errors.infectionMeanTempMax = t(
      'anomaly.form.validation.risk_season_temp_range_invalid'
    );
  }
}

function validateInfectionMoisture(state: AnomalyFormState, errors: Errors) {
  const hours = parseNum(state.infectionHumidHours);
  const precip = parseNum(state.infectionMinPrecipitation);

  if (hours === undefined && precip === undefined) {
    errors.infectionMoisture = t(
      'anomaly.form.validation.infection_moisture_required'
    );
    return;
  }

  if (
    hours !== undefined &&
    (!Number.isInteger(hours) || hours < 1 || hours > 24)
  ) {
    errors.infectionHumidHours = t(
      'anomaly.form.validation.infection_humid_hours_invalid'
    );
  }

  if (precip !== undefined && (precip <= 0 || precip > 100)) {
    errors.infectionMinPrecipitation = t(
      'anomaly.form.validation.infection_precipitation_invalid'
    );
  }
}

export function validateAnomalySeason(state: AnomalyFormState, errors: Errors) {
  if (state.category === 'disorder' || state.category === '') {
    return;
  }

  if (state.hasRiskSeason) {
    if (state.riskSeasonMonths.length === 0) {
      errors.riskSeasonMonths = t(
        'anomaly.form.validation.risk_season_months_required'
      );
    }
    validateRiskSeasonMeanTemp(state, errors);
  }

  if (state.hasInfectionCriteria) {
    if (state.category !== 'disease' || !state.hasRiskSeason) {
      errors.infectionCriteria = t(
        'anomaly.form.validation.infection_disease_only'
      );
      return;
    }
    validateInfectionConsecutiveDays(state, errors);
    validateInfectionThermal(state, errors);
    validateInfectionMoisture(state, errors);
  }
}
