export const LOG_TYPES = {
  watering: 'watering',
  fertilization: 'fertilization',
  pruning: 'pruning',
  harvest: 'harvest',
  treatment: 'treatment',
  transplant: 'transplant',
  recovery: 'recovery',
  handover: 'handover',
  weeding: 'weeding',
  mulching: 'mulching',
  staking: 'staking',
  soilPreparation: 'soilPreparation',
  thinning: 'thinning',
  prickingOut: 'prickingOut',
  sowing: 'sowing',
  seedlingPlanting: 'seedlingPlanting'
} as const;

export type LogType = (typeof LOG_TYPES)[keyof typeof LOG_TYPES];

export const RECORDABLE_LOG_TYPES = [
  LOG_TYPES.watering,
  LOG_TYPES.fertilization,
  LOG_TYPES.pruning,
  LOG_TYPES.harvest,
  LOG_TYPES.treatment,
  LOG_TYPES.recovery,
  LOG_TYPES.weeding,
  LOG_TYPES.mulching,
  LOG_TYPES.staking,
  LOG_TYPES.soilPreparation
] as const satisfies readonly LogType[];

export type RecordableLogType = (typeof RECORDABLE_LOG_TYPES)[number];

const BED_MOVE_LOG_TYPES = [
  LOG_TYPES.transplant,
  LOG_TYPES.prickingOut
] as const satisfies readonly LogType[];

export const LOG_SCOPES = {
  bed: 'bed',
  instance: 'instance',
  crops: 'crops'
} as const;

export type LogScope = (typeof LOG_SCOPES)[keyof typeof LOG_SCOPES];

export const HANDOVER_DIRECTIONS = {
  departure: 'departure',
  arrival: 'arrival'
} as const;

export type HandoverDirection =
  (typeof HANDOVER_DIRECTIONS)[keyof typeof HANDOVER_DIRECTIONS];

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

export const LOG_MULCH_MATERIALS = [
  'straw',
  'leaves',
  'grassClippings',
  'woodChips',
  'compost',
  'cardboard',
  'film',
  'other'
] as const;

export type LogMulchMaterial = (typeof LOG_MULCH_MATERIALS)[number];

export const LOG_SOIL_METHODS = [
  'digging',
  'ploughing',
  'tilling',
  'loosening',
  'raking',
  'other'
] as const;

export type LogSoilMethod = (typeof LOG_SOIL_METHODS)[number];

export const LOG_AMOUNT_UNITS = ['g', 'kg', 'ml', 'l'] as const;

export type LogAmountUnit = (typeof LOG_AMOUNT_UNITS)[number];

export const LOG_CONCENTRATION_UNITS = ['ml/l', 'g/l'] as const;

export type LogConcentrationUnit = (typeof LOG_CONCENTRATION_UNITS)[number];

function guardFor<T extends string>(values: readonly T[]) {
  return (value: unknown): value is T =>
    (values as readonly unknown[]).includes(value);
}

export const isLogType = guardFor(Object.values(LOG_TYPES));
export const isBedMoveLogType = guardFor(BED_MOVE_LOG_TYPES);
export const isLogScope = guardFor(Object.values(LOG_SCOPES));
export const isHandoverDirection = guardFor(Object.values(HANDOVER_DIRECTIONS));
export const isLogFertilizationMethod = guardFor(LOG_FERTILIZATION_METHODS);
export const isLogPruningKind = guardFor(LOG_PRUNING_KINDS);
export const isLogPruningIntensity = guardFor(LOG_PRUNING_INTENSITIES);
export const isLogTreatmentTarget = guardFor(LOG_TREATMENT_TARGETS);
export const isLogMulchMaterial = guardFor(LOG_MULCH_MATERIALS);
export const isLogSoilMethod = guardFor(LOG_SOIL_METHODS);
export const isLogAmountUnit = guardFor(LOG_AMOUNT_UNITS);
export const isLogConcentrationUnit = guardFor(LOG_CONCENTRATION_UNITS);
