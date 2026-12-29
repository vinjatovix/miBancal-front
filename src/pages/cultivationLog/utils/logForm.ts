import type {
  LogAmountUnit,
  LogConcentrationUnit,
  LogFertilizationMethod,
  LogPruningIntensity,
  LogPruningKind,
  LogScope,
  LogTreatmentTarget,
  RecordableLogType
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
  readonly target: LogTreatmentTarget | '';
  readonly anomalySlug: string;
  readonly notes: string;
}

export type LogFormField =
  | 'bedId'
  | 'plantInstanceId'
  | 'cropKey'
  | 'plantInstanceIds'
  | 'type'
  | 'date'
  | 'plantId'
  | 'liters'
  | 'grams'
  | 'product'
  | 'method'
  | 'amount'
  | 'concentration'
  | 'kind'
  | 'intensity'
  | 'target'
  | 'anomalySlug'
  | 'notes';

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
  watering: ['liters'],
  fertilization: [...PRODUCT_FIELDS, 'method'],
  pruning: ['kind', 'intensity'],
  harvest: ['grams'],
  treatment: [...PRODUCT_FIELDS, 'target', 'anomalySlug'],
  recovery: ['anomalySlug']
};

export function initialLogFormValues(today: string): LogFormValues {
  return {
    scope: 'bed',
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
    target: '',
    anomalySlug: '',
    notes: ''
  };
}

export function asksForSpecies(
  values: Pick<LogFormValues, 'scope' | 'type'>
): boolean {
  return (
    values.scope === 'bed' &&
    (values.type === 'harvest' || values.type === 'pruning')
  );
}

export function visibleLogFields(
  values: Pick<LogFormValues, 'scope' | 'type'>
): ReadonlySet<LogFormField> {
  return new Set([
    ...ALWAYS_VISIBLE,
    ...(values.scope === 'instance' ? (['plantInstanceId'] as const) : []),
    ...(values.scope === 'crops'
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
    next.type === 'treatment' &&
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
