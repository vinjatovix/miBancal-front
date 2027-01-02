import {
  LOG_SCOPES,
  LOG_TYPES,
  type LogAmountUnit,
  type LogConcentrationUnit,
  type LogFertilizationMethod,
  type LogMulchMaterial,
  type LogPruningIntensity,
  type LogPruningKind,
  type LogScope,
  type LogSoilMethod,
  type LogTreatmentTarget,
  type RecordableLogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { fitsTarget } from './anomalyTargetFit';

export interface LogFormValues {
  readonly scope: LogScope;
  readonly bedId: string;
  readonly plantInstanceId: string;
  readonly cropKey: string;
  readonly plantInstanceIds: readonly string[];
  readonly type: RecordableLogType | '';
  readonly date: string;
  readonly plantId: string;
  readonly liters: string;
  readonly grams: string;
  readonly gardenInputSlug: string;
  readonly productName: string;
  readonly method: LogFertilizationMethod | '';
  readonly amount: string;
  readonly amountUnit: LogAmountUnit;
  readonly concentration: string;
  readonly concentrationUnit: LogConcentrationUnit;
  readonly kind: LogPruningKind | '';
  readonly intensity: LogPruningIntensity | '';
  readonly material: LogMulchMaterial | '';
  readonly soilMethod: LogSoilMethod | '';
  readonly target: LogTreatmentTarget | '';
  readonly anomalySlug: string;
  readonly notes: string;
}

export const LOG_FORM_FIELDS = [
  'bedId',
  'plantInstanceId',
  'cropKey',
  'plantInstanceIds',
  'type',
  'date',
  'plantId',
  'liters',
  'grams',
  'product',
  'method',
  'amount',
  'concentration',
  'kind',
  'intensity',
  'material',
  'soilMethod',
  'target',
  'anomalySlug',
  'notes'
] as const;

export type LogFormField = (typeof LOG_FORM_FIELDS)[number];

export type AnomalyCategoryLookup = (slug: string) => string | undefined;

const ALWAYS_VISIBLE: readonly LogFormField[] = [
  'bedId',
  'type',
  'date',
  'notes'
];

const PRODUCT_FIELDS: readonly LogFormField[] = [
  'product',
  'amount',
  'concentration'
];

const FIELDS_BY_TYPE: Readonly<
  Record<RecordableLogType, readonly LogFormField[]>
> = {
  [LOG_TYPES.watering]: ['liters'],
  [LOG_TYPES.fertilization]: [...PRODUCT_FIELDS, 'method'],
  [LOG_TYPES.pruning]: ['kind', 'intensity'],
  [LOG_TYPES.harvest]: ['grams'],
  [LOG_TYPES.treatment]: [...PRODUCT_FIELDS, 'target', 'anomalySlug'],
  [LOG_TYPES.recovery]: ['anomalySlug'],
  [LOG_TYPES.weeding]: [],
  [LOG_TYPES.mulching]: ['material'],
  [LOG_TYPES.staking]: [],
  [LOG_TYPES.soilPreparation]: ['soilMethod']
};

export function initialLogFormValues(today: string): LogFormValues {
  return {
    scope: LOG_SCOPES.bed,
    bedId: '',
    plantInstanceId: '',
    cropKey: '',
    plantInstanceIds: [],
    type: '',
    date: today,
    plantId: '',
    liters: '',
    grams: '',
    gardenInputSlug: '',
    productName: '',
    method: '',
    amount: '',
    amountUnit: 'g',
    concentration: '',
    concentrationUnit: 'ml/l',
    kind: '',
    intensity: '',
    material: '',
    soilMethod: '',
    target: '',
    anomalySlug: '',
    notes: ''
  };
}

export function asksForSpecies(
  values: Pick<LogFormValues, 'scope' | 'type'>
): boolean {
  return (
    values.scope === LOG_SCOPES.bed &&
    (values.type === LOG_TYPES.harvest || values.type === LOG_TYPES.pruning)
  );
}

export function workFieldsOf(type: RecordableLogType): readonly LogFormField[] {
  return ['date', ...FIELDS_BY_TYPE[type], 'notes'];
}

export function hasDetailFields(type: RecordableLogType): boolean {
  return FIELDS_BY_TYPE[type].length > 0;
}

export function visibleLogFields(
  values: Pick<LogFormValues, 'scope' | 'type'>
): ReadonlySet<LogFormField> {
  return new Set([
    ...ALWAYS_VISIBLE,
    ...(values.scope === LOG_SCOPES.instance
      ? (['plantInstanceId'] as const)
      : []),
    ...(values.scope === LOG_SCOPES.crops
      ? (['cropKey', 'plantInstanceIds'] as const)
      : []),
    ...(asksForSpecies(values) ? (['plantId'] as const) : []),
    ...(values.type === '' ? [] : FIELDS_BY_TYPE[values.type])
  ]);
}

function withPlaceReset(
  values: LogFormValues,
  next: LogFormValues
): LogFormValues {
  const movesPlace = next.scope !== values.scope || next.bedId !== values.bedId;
  return movesPlace
    ? {
        ...next,
        plantInstanceId: '',
        plantId: '',
        cropKey: '',
        plantInstanceIds: []
      }
    : next;
}

function withProductChoice(
  patch: Partial<LogFormValues>,
  next: LogFormValues
): LogFormValues {
  if (patch.productName?.trim()) return { ...next, gardenInputSlug: '' };
  if (patch.gardenInputSlug) return { ...next, productName: '' };
  return next;
}

function withFittingAnomaly(
  next: LogFormValues,
  categoryOf: AnomalyCategoryLookup
): LogFormValues {
  const isMisfit =
    next.type === LOG_TYPES.treatment &&
    next.target !== '' &&
    next.anomalySlug !== '' &&
    !fitsTarget(categoryOf(next.anomalySlug), next.target);
  return isMisfit ? { ...next, anomalySlug: '' } : next;
}

export function changeLogForm(
  values: LogFormValues,
  patch: Partial<LogFormValues>,
  categoryOf: AnomalyCategoryLookup
): LogFormValues {
  const next = { ...values, ...patch };
  return withFittingAnomaly(
    withProductChoice(patch, withPlaceReset(values, next)),
    categoryOf
  );
}
