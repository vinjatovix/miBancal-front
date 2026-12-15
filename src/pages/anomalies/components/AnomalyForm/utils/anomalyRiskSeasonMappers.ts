import type {
  Anomaly,
  InfectionCriteria,
  InfectionCriteriaPatch,
  RiskSeason,
  UpdateAnomalyRequest
} from '../../../../../types/Anomaly/Anomaly';
import type { AnomalyFormState } from '../types';
import { uniqueLines } from './anomalyFormLines';

export function initialSeasonFormState() {
  return {
    hasRiskSeason: false,
    riskSeasonMonths: [] as number[],
    riskSeasonTempMin: '',
    riskSeasonTempMax: '',
    riskSeasonApproximate: false,
    riskSeasonSources: '',
    hasInfectionCriteria: false,
    infectionConsecutiveDays: '1',
    infectionMinTemp: '',
    infectionMeanTempMin: '',
    infectionMeanTempMax: '',
    infectionHumidHours: '',
    infectionMinPrecipitation: '',
    infectionApproximate: false,
    infectionSources: ''
  };
}

export function anomalySeasonToFormState(anomaly: Anomaly) {
  const { riskSeason, infectionCriteria } = anomaly;
  const initial = initialSeasonFormState();

  if (!riskSeason) {
    return initial;
  }

  const seasonState = {
    ...initial,
    hasRiskSeason: true,
    riskSeasonMonths: [...riskSeason.months],
    riskSeasonTempMin:
      riskSeason.meanTemperature?.min !== undefined
        ? String(riskSeason.meanTemperature.min)
        : '',
    riskSeasonTempMax:
      riskSeason.meanTemperature?.max !== undefined
        ? String(riskSeason.meanTemperature.max)
        : '',
    riskSeasonApproximate: Boolean(riskSeason.approximate),
    riskSeasonSources: (riskSeason.sources ?? []).join('\n')
  };

  if (!infectionCriteria) {
    return seasonState;
  }

  return {
    ...seasonState,
    hasInfectionCriteria: true,
    infectionConsecutiveDays: String(infectionCriteria.consecutiveDays ?? 1),
    infectionMinTemp:
      infectionCriteria.minimumTemperature !== undefined
        ? String(infectionCriteria.minimumTemperature)
        : '',
    infectionMeanTempMin:
      infectionCriteria.meanTemperature?.min !== undefined
        ? String(infectionCriteria.meanTemperature.min)
        : '',
    infectionMeanTempMax:
      infectionCriteria.meanTemperature?.max !== undefined
        ? String(infectionCriteria.meanTemperature.max)
        : '',
    infectionHumidHours:
      infectionCriteria.humidHours !== undefined
        ? String(infectionCriteria.humidHours)
        : '',
    infectionMinPrecipitation:
      infectionCriteria.minimumPrecipitation !== undefined
        ? String(infectionCriteria.minimumPrecipitation)
        : '',
    infectionApproximate: Boolean(infectionCriteria.approximate),
    infectionSources: (infectionCriteria.sources ?? []).join('\n')
  };
}

function parseOptionalNumber(val: string): number | undefined {
  const trimmed = val.trim();
  if (trimmed === '') return undefined;
  const num = Number(trimmed);
  return Number.isNaN(num) ? undefined : num;
}

export function formStateToRiskSeason(
  state: AnomalyFormState
): RiskSeason | undefined {
  if (!state.hasRiskSeason || state.category === 'disorder') {
    return undefined;
  }
  const min = parseOptionalNumber(state.riskSeasonTempMin);
  const max = parseOptionalNumber(state.riskSeasonTempMax);
  const meanTemperature = {
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {})
  };
  const sources = uniqueLines(state.riskSeasonSources);
  return {
    months: [...new Set(state.riskSeasonMonths)].sort((a, b) => a - b),
    meanTemperature,
    ...(state.riskSeasonApproximate ? { approximate: true } : {}),
    ...(sources.length > 0 ? { sources } : {})
  };
}

export function formStateToInfectionCriteria(
  state: AnomalyFormState
): InfectionCriteria | undefined {
  if (
    !state.hasRiskSeason ||
    !state.hasInfectionCriteria ||
    state.category !== 'disease'
  ) {
    return undefined;
  }
  const consecutiveDays =
    Number.parseInt(state.infectionConsecutiveDays, 10) || 1;
  const minimumTemperature = parseOptionalNumber(state.infectionMinTemp);
  const meanMin = parseOptionalNumber(state.infectionMeanTempMin);
  const meanMax = parseOptionalNumber(state.infectionMeanTempMax);
  const hasMean = meanMin !== undefined || meanMax !== undefined;
  const meanTemperature = hasMean
    ? {
        ...(meanMin !== undefined ? { min: meanMin } : {}),
        ...(meanMax !== undefined ? { max: meanMax } : {})
      }
    : undefined;
  const humidHours = parseOptionalNumber(state.infectionHumidHours);
  const minimumPrecipitation = parseOptionalNumber(
    state.infectionMinPrecipitation
  );
  const sources = uniqueLines(state.infectionSources);

  return {
    consecutiveDays,
    ...(minimumTemperature !== undefined ? { minimumTemperature } : {}),
    ...(meanTemperature ? { meanTemperature } : {}),
    ...(humidHours !== undefined ? { humidHours } : {}),
    ...(minimumPrecipitation !== undefined ? { minimumPrecipitation } : {}),
    ...(state.infectionApproximate ? { approximate: true } : {}),
    ...(sources.length > 0 ? { sources } : {})
  };
}

export function changedRiskSeason(
  state: AnomalyFormState,
  initial: AnomalyFormState
): Pick<UpdateAnomalyRequest, 'riskSeason'> {
  if (
    initial.hasRiskSeason &&
    (!state.hasRiskSeason || state.category === 'disorder')
  ) {
    return { riskSeason: null };
  }
  if (!state.hasRiskSeason || state.category === 'disorder') {
    return {};
  }
  const current = formStateToRiskSeason(state);
  const initialSeason = formStateToRiskSeason(initial);
  if (JSON.stringify(current) === JSON.stringify(initialSeason)) {
    return {};
  }
  return { riskSeason: current };
}

function patchField<T>(
  current: T | undefined,
  hadInitial: boolean
): T | null | undefined {
  if (current !== undefined) return current;
  return hadInitial ? null : undefined;
}

function buildInfectionCriteriaPatch(
  current: InfectionCriteria,
  initial?: InfectionCriteria
): InfectionCriteriaPatch {
  const patch: InfectionCriteriaPatch = {
    consecutiveDays: current.consecutiveDays
  };

  const minTemp = patchField(
    current.minimumTemperature,
    initial?.minimumTemperature !== undefined
  );
  if (minTemp !== undefined) patch.minimumTemperature = minTemp;

  const meanTemp = patchField(
    current.meanTemperature,
    initial?.meanTemperature !== undefined
  );
  if (meanTemp !== undefined) patch.meanTemperature = meanTemp;

  const humid = patchField(
    current.humidHours,
    initial?.humidHours !== undefined
  );
  if (humid !== undefined) patch.humidHours = humid;

  const precip = patchField(
    current.minimumPrecipitation,
    initial?.minimumPrecipitation !== undefined
  );
  if (precip !== undefined) patch.minimumPrecipitation = precip;

  const approx = patchField(current.approximate, Boolean(initial?.approximate));
  if (approx !== undefined) patch.approximate = approx;

  const sources = patchField(
    current.sources,
    Boolean(initial?.sources && initial.sources.length > 0)
  );
  if (sources !== undefined) patch.sources = sources;

  return patch;
}

export function changedInfectionCriteria(
  state: AnomalyFormState,
  initial: AnomalyFormState
): Pick<UpdateAnomalyRequest, 'infectionCriteria'> {
  if (
    initial.hasInfectionCriteria &&
    (!state.hasInfectionCriteria ||
      !state.hasRiskSeason ||
      state.category !== 'disease')
  ) {
    return { infectionCriteria: null };
  }
  if (
    !state.hasInfectionCriteria ||
    !state.hasRiskSeason ||
    state.category !== 'disease'
  ) {
    return {};
  }

  const currentCriteria = formStateToInfectionCriteria(state);
  if (!currentCriteria) {
    return {};
  }

  const initialCriteria = formStateToInfectionCriteria(initial);
  if (JSON.stringify(currentCriteria) === JSON.stringify(initialCriteria)) {
    return {};
  }

  return {
    infectionCriteria: buildInfectionCriteriaPatch(
      currentCriteria,
      initialCriteria
    )
  };
}
