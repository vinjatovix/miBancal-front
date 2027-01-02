import { parseQuantity } from '../../../shared/utils/parseQuantity';
import type {
  LoggedAmount,
  LoggedConcentration,
  LoggedProduct,
  RecordableWork
} from '../../../types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../types/CultivationLog/CultivationLogRequest';
import {
  LOG_SCOPES,
  LOG_TYPES,
  type RecordableLogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { asksForSpecies, type LogFormValues } from './logForm';

type WorkOf<T extends RecordableLogType> = Extract<
  RecordableWork,
  { readonly type: T }
>;

function numberOf(text: string): number | undefined {
  const parsed = parseQuantity(text);
  return parsed.status === 'valid' ? parsed.value : undefined;
}

function present<T extends object>(source: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(source).filter(
      ([, value]) => value !== undefined && value !== ''
    )
  ) as Partial<T>;
}

function detailsOf<T extends object>(source: T): { details?: Partial<T> } {
  const details = present(source);
  return Object.keys(details).length > 0 ? { details } : {};
}

function measure<U extends string>(
  text: string,
  unit: U
): { readonly value: number; readonly unit: U } | undefined {
  const value = numberOf(text);
  return value === undefined ? undefined : { value, unit };
}

function productOf(values: LogFormValues): LoggedProduct {
  return values.gardenInputSlug
    ? { gardenInputSlug: values.gardenInputSlug }
    : { name: values.productName.trim() };
}

function productDetails(values: LogFormValues): {
  readonly product: LoggedProduct;
  readonly amount?: LoggedAmount;
  readonly concentration?: LoggedConcentration;
} {
  return {
    product: productOf(values),
    ...present({
      amount: measure(values.amount, values.amountUnit),
      concentration: measure(values.concentration, values.concentrationUnit)
    })
  };
}

function speciesOf(values: LogFormValues): { readonly plantId?: string } {
  return asksForSpecies(values) && values.plantId
    ? { plantId: values.plantId }
    : {};
}

const WORK_BUILDERS: {
  readonly [T in RecordableLogType]: (values: LogFormValues) => WorkOf<T>;
} = {
  [LOG_TYPES.watering]: (values) => ({
    type: LOG_TYPES.watering,
    ...detailsOf({ amountLiters: numberOf(values.liters) })
  }),
  [LOG_TYPES.fertilization]: (values) => ({
    type: LOG_TYPES.fertilization,
    details: {
      ...productDetails(values),
      method: values.method || 'soil'
    }
  }),
  [LOG_TYPES.pruning]: (values) => ({
    type: LOG_TYPES.pruning,
    ...speciesOf(values),
    ...detailsOf({
      kind: values.kind || undefined,
      intensity: values.intensity || undefined
    })
  }),
  [LOG_TYPES.harvest]: (values) => ({
    type: LOG_TYPES.harvest,
    ...speciesOf(values),
    ...detailsOf({ yieldGrams: numberOf(values.grams) })
  }),
  [LOG_TYPES.treatment]: (values) => ({
    type: LOG_TYPES.treatment,
    details: {
      target: values.target || 'pest',
      ...productDetails(values),
      ...present({ anomalySlug: values.anomalySlug })
    }
  }),
  [LOG_TYPES.recovery]: (values) => ({
    type: LOG_TYPES.recovery,
    details: { anomalySlug: values.anomalySlug }
  }),
  [LOG_TYPES.weeding]: () => ({ type: LOG_TYPES.weeding }),
  [LOG_TYPES.mulching]: (values) => ({
    type: LOG_TYPES.mulching,
    ...detailsOf({ material: values.material || undefined })
  }),
  [LOG_TYPES.staking]: () => ({ type: LOG_TYPES.staking }),
  [LOG_TYPES.soilPreparation]: (values) => ({
    type: LOG_TYPES.soilPreparation,
    ...detailsOf({ method: values.soilMethod || undefined })
  })
};

export function workOf<T extends RecordableLogType>(
  type: T,
  values: LogFormValues
): WorkOf<T> {
  return WORK_BUILDERS[type](values);
}

function targetOf(values: LogFormValues) {
  if (values.scope === LOG_SCOPES.crops) {
    return {
      scope: LOG_SCOPES.crops,
      bedId: values.bedId,
      plantInstanceIds: [...values.plantInstanceIds]
    };
  }
  if (values.scope === LOG_SCOPES.bed) {
    return { scope: LOG_SCOPES.bed, bedId: values.bedId };
  }
  return {
    scope: LOG_SCOPES.instance,
    plantInstanceId: values.plantInstanceId
  };
}

export function buildLogRequest(
  values: LogFormValues,
  id: string
): RecordCultivationLogEntryRequest {
  const type: RecordableLogType = values.type || LOG_TYPES.watering;
  const notes = values.notes.trim();
  return {
    id,
    date: values.date,
    ...(notes ? { notes } : {}),
    ...targetOf(values),
    ...workOf(type, values)
  };
}
