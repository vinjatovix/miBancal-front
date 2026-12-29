import { parseQuantity } from '../../../shared/utils/parseQuantity';
import type {
  LoggedAmount,
  LoggedConcentration,
  LoggedProduct,
  RecordableWork
} from '../../../types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../types/CultivationLog/CultivationLogRequest';
import type { RecordableLogType } from '../../../types/CultivationLog/cultivationLogValues';
import { asksForSpecies, type LogFormValues } from './logForm';

type WorkBuilder = (values: LogFormValues) => RecordableWork;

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

const WORK_BUILDERS: Readonly<Record<RecordableLogType, WorkBuilder>> = {
  watering: (values) => ({
    type: 'watering',
    ...detailsOf({ amountLiters: numberOf(values.liters) })
  }),
  fertilization: (values) => ({
    type: 'fertilization',
    details: {
      ...productDetails(values),
      method: values.method || 'soil'
    }
  }),
  pruning: (values) => ({
    type: 'pruning',
    ...speciesOf(values),
    ...detailsOf({
      kind: values.kind || undefined,
      intensity: values.intensity || undefined
    })
  }),
  harvest: (values) => ({
    type: 'harvest',
    ...speciesOf(values),
    ...detailsOf({ yieldGrams: numberOf(values.grams) })
  }),
  treatment: (values) => ({
    type: 'treatment',
    details: {
      target: values.target || 'pest',
      ...productDetails(values),
      ...present({ anomalySlug: values.anomalySlug })
    }
  }),
  recovery: (values) => ({
    type: 'recovery',
    details: { anomalySlug: values.anomalySlug }
  })
};

function targetOf(values: LogFormValues) {
  if (values.scope === 'crops') {
    return {
      scope: 'crops' as const,
      bedId: values.bedId,
      plantInstanceIds: [...values.plantInstanceIds]
    };
  }
  if (values.scope === 'bed') {
    return { scope: 'bed' as const, bedId: values.bedId };
  }
  return {
    scope: 'instance' as const,
    plantInstanceId: values.plantInstanceId
  };
}

export function buildLogRequest(
  values: LogFormValues,
  id: string
): RecordCultivationLogEntryRequest {
  const type: RecordableLogType = values.type || 'watering';
  const notes = values.notes.trim();
  return {
    id,
    date: values.date,
    ...(notes ? { notes } : {}),
    ...targetOf(values),
    ...WORK_BUILDERS[type](values)
  };
}
