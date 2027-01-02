import type { CropOption } from '../../../shared/utils/gardenLookup';
import type {
  CultivationLogEntry,
  FertilizationDetails,
  LoggedProduct
} from '../../../types/CultivationLog/CultivationLogEntry';
import { LOG_TYPES } from '../../../types/CultivationLog/cultivationLogValues';
import type { LogFormValues } from '../../cultivationLog/utils/logForm';
import {
  completionValues,
  GRAMS_PER_KILO,
  type HarvestRows
} from './completionForm';

type HarvestEntry = Extract<
  CultivationLogEntry,
  { readonly type: typeof LOG_TYPES.harvest }
>;

function quantityText(value: number | undefined): string {
  return value === undefined ? '' : String(value).replace('.', ',');
}

function productValues(product: LoggedProduct): Partial<LogFormValues> {
  return 'gardenInputSlug' in product
    ? { gardenInputSlug: product.gardenInputSlug }
    : { productName: product.name };
}

function measuredValues({
  product,
  amount,
  concentration
}: Pick<
  FertilizationDetails,
  'product' | 'amount' | 'concentration'
>): Partial<LogFormValues> {
  return {
    ...productValues(product),
    ...(amount && {
      amount: quantityText(amount.value),
      amountUnit: amount.unit
    }),
    ...(concentration && {
      concentration: quantityText(concentration.value),
      concentrationUnit: concentration.unit
    })
  };
}

function detailValues(entry: CultivationLogEntry): Partial<LogFormValues> {
  switch (entry.type) {
    case LOG_TYPES.watering:
      return { liters: quantityText(entry.details?.amountLiters) };
    case LOG_TYPES.fertilization:
      return {
        ...measuredValues(entry.details),
        method: entry.details.method
      };
    case LOG_TYPES.treatment:
      return {
        ...measuredValues(entry.details),
        target: entry.details.target,
        anomalySlug: entry.details.anomalySlug ?? ''
      };
    case LOG_TYPES.pruning:
      return {
        kind: entry.details?.kind ?? '',
        intensity: entry.details?.intensity ?? ''
      };
    case LOG_TYPES.mulching:
      return { material: entry.details?.material ?? '' };
    case LOG_TYPES.soilPreparation:
      return { soilMethod: entry.details?.method ?? '' };
    default:
      return {};
  }
}

export function recordedValues(
  entries: readonly CultivationLogEntry[],
  today: string
): LogFormValues {
  const empty = completionValues(today);
  const [entry] = entries;
  return entry
    ? {
        ...empty,
        ...detailValues(entry),
        date: entry.date,
        notes: entry.notes ?? ''
      }
    : empty;
}

function speciesOfHarvest(
  entry: HarvestEntry,
  cropsById: ReadonlyMap<string, CropOption>
): string | undefined {
  return (
    entry.plantId ??
    entry.cropsSnapshot?.[0]?.plantId ??
    cropsById.get(entry.plantInstanceId ?? '')?.plantId
  );
}

export function recordedHarvest(
  entries: readonly CultivationLogEntry[],
  cropsById: ReadonlyMap<string, CropOption>
): HarvestRows {
  return Object.fromEntries(
    entries
      .filter((entry) => entry.type === LOG_TYPES.harvest)
      .flatMap((entry) => {
        const plantId = speciesOfHarvest(entry, cropsById);
        const grams = entry.details?.yieldGrams;
        const kilos = quantityText(
          grams === undefined ? undefined : grams / GRAMS_PER_KILO
        );
        return plantId ? [[plantId, { isPicked: true, kilos }]] : [];
      })
  );
}
