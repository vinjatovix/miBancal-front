export const LOG_TYPES = [
  'watering',
  'fertilization',
  'pruning',
  'harvest',
  'treatment',
  'transplant',
  'recovery'
] as const;

export type LogType = (typeof LOG_TYPES)[number];

export const RECORDABLE_LOG_TYPES = [
  'watering',
  'fertilization',
  'pruning',
  'harvest',
  'treatment',
  'recovery'
] as const satisfies readonly LogType[];

export type RecordableLogType = (typeof RECORDABLE_LOG_TYPES)[number];

export const LOG_SCOPES = ['bed', 'instance'] as const;

export type LogScope = (typeof LOG_SCOPES)[number];

export const LOG_FERTILIZATION_METHODS = [
  'soil',
  'foliar',
  'fertigation'
] as const;

export type LogFertilizationMethod = (typeof LOG_FERTILIZATION_METHODS)[number];

export const LOG_PRUNING_KINDS = [
  'formation',
  'maintenance',
  'rejuvenation'
] as const;

export type LogPruningKind = (typeof LOG_PRUNING_KINDS)[number];

export const LOG_PRUNING_INTENSITIES = ['low', 'moderate', 'high'] as const;

export type LogPruningIntensity = (typeof LOG_PRUNING_INTENSITIES)[number];

export const LOG_TREATMENT_TARGETS = ['pest', 'fungus', 'disease'] as const;

export type LogTreatmentTarget = (typeof LOG_TREATMENT_TARGETS)[number];

export const LOG_AMOUNT_UNITS = ['g', 'kg', 'ml', 'l'] as const;

export type LogAmountUnit = (typeof LOG_AMOUNT_UNITS)[number];

export const LOG_CONCENTRATION_UNITS = ['ml/l', 'g/l'] as const;

export type LogConcentrationUnit = (typeof LOG_CONCENTRATION_UNITS)[number];

function guardFor<T extends string>(values: readonly T[]) {
  return (value: unknown): value is T =>
    (values as readonly unknown[]).includes(value);
}

export const isLogType = guardFor(LOG_TYPES);
export const isRecordableLogType = guardFor(RECORDABLE_LOG_TYPES);
export const isLogScope = guardFor(LOG_SCOPES);
export const isLogFertilizationMethod = guardFor(LOG_FERTILIZATION_METHODS);
export const isLogPruningKind = guardFor(LOG_PRUNING_KINDS);
export const isLogPruningIntensity = guardFor(LOG_PRUNING_INTENSITIES);
export const isLogTreatmentTarget = guardFor(LOG_TREATMENT_TARGETS);
export const isLogAmountUnit = guardFor(LOG_AMOUNT_UNITS);
export const isLogConcentrationUnit = guardFor(LOG_CONCENTRATION_UNITS);
