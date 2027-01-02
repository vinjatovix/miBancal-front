import { isCalendarDate } from '../../../shared/utils/calendarDay';
import { parseQuantity } from '../../../shared/utils/parseQuantity';
import {
  LOG_SCOPES,
  LOG_TYPES,
  type RecordableLogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { isCropInBedOnDate } from './cropDateFilter';
import {
  visibleLogFields,
  workFieldsOf,
  type LogFormField,
  type LogFormValues
} from './logForm';

export type LogClientError =
  | 'required'
  | 'invalidDate'
  | 'futureDate'
  | 'invalidQuantity'
  | 'thousandsSeparator'
  | 'productNameTooLong'
  | 'notesTooLong'
  | 'emptyCropSet'
  | 'cropSetTooLarge'
  | 'cropInactiveOnDate'
  | 'harvestSpeciesMismatch';

export type LogFieldError =
  | LogClientError
  | { readonly cropGoneAfter: string }
  | { readonly server: string };

export type LogFormErrors = Partial<Record<LogFormField, LogFieldError>>;

export interface LogFormCropInfo {
  readonly id: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly enteredAt: string;
  readonly movedAwayAt?: string;
  readonly lastKnownDay?: string;
}

export interface LogFormContext {
  readonly today: string;
  readonly lastKnownDay?: string;
  readonly cropsById?: ReadonlyMap<string, LogFormCropInfo>;
}

type Rule = (
  values: LogFormValues,
  context: LogFormContext
) => LogFieldError | undefined;

const PRODUCT_NAME_MAX = 120;
const NOTES_MAX = 1000;

function required(value: string): LogClientError | undefined {
  return value.trim() === '' ? 'required' : undefined;
}

function quantity(text: string): LogClientError | undefined {
  const parsed = parseQuantity(text);
  return parsed.status === 'invalid' ? parsed.error : undefined;
}

function dayError(date: string, today: string): LogClientError | undefined {
  if (date === '') return 'required';
  if (!isCalendarDate(date)) return 'invalidDate';
  return date > today ? 'futureDate' : undefined;
}

function cropGoneError(
  { date, scope }: LogFormValues,
  lastKnownDay: string | undefined
): LogFieldError | undefined {
  const isAfterCrop =
    scope === LOG_SCOPES.instance &&
    lastKnownDay !== undefined &&
    date > lastKnownDay;
  return isAfterCrop ? { cropGoneAfter: lastKnownDay } : undefined;
}

function dateError(
  values: LogFormValues,
  { today, lastKnownDay }: LogFormContext
): LogFieldError | undefined {
  return dayError(values.date, today) ?? cropGoneError(values, lastKnownDay);
}

function productError(values: LogFormValues): LogClientError | undefined {
  const name = values.productName.trim();
  if (name.length > PRODUCT_NAME_MAX) return 'productNameTooLong';
  return values.gardenInputSlug === '' && name === '' ? 'required' : undefined;
}

function isPlantInactive(
  crop: LogFormCropInfo | undefined,
  bedId: string,
  date: string
): boolean {
  return !isCropInBedOnDate(crop, date, bedId);
}

function hasMixedHarvestSpecies(
  ids: readonly string[],
  cropsById: ReadonlyMap<string, LogFormCropInfo>
): boolean {
  const species = new Set(
    ids.map((id) => cropsById.get(id)?.plantId).filter(Boolean)
  );
  return species.size > 1;
}

function plantInstanceIdsError(
  values: LogFormValues,
  { cropsById }: LogFormContext
): LogClientError | undefined {
  if (values.plantInstanceIds.length === 0) {
    return values.cropKey ? 'emptyCropSet' : 'required';
  }
  if (values.plantInstanceIds.length > 1000) return 'cropSetTooLarge';
  if (!cropsById) return undefined;
  const hasInactive = values.plantInstanceIds.some((id) =>
    isPlantInactive(cropsById.get(id), values.bedId, values.date)
  );
  if (hasInactive) return 'cropInactiveOnDate';
  if (
    values.type === LOG_TYPES.harvest &&
    hasMixedHarvestSpecies(values.plantInstanceIds, cropsById)
  ) {
    return 'harvestSpeciesMismatch';
  }
  return undefined;
}

const RULES: Readonly<Record<LogFormField, Rule>> = {
  bedId: (values) => required(values.bedId),
  plantInstanceId: (values) => required(values.plantInstanceId),
  cropKey: (values) => required(values.cropKey),
  plantInstanceIds: plantInstanceIdsError,
  type: (values) => required(values.type),
  date: dateError,
  plantId: (values) =>
    values.type === LOG_TYPES.harvest ? required(values.plantId) : undefined,
  liters: (values) => quantity(values.liters),
  grams: (values) => quantity(values.grams),
  product: productError,
  method: (values) => required(values.method),
  amount: (values) => quantity(values.amount),
  concentration: (values) => quantity(values.concentration),
  kind: () => undefined,
  intensity: () => undefined,
  material: () => undefined,
  soilMethod: () => undefined,
  target: (values) => required(values.target),
  anomalySlug: (values) =>
    values.type === LOG_TYPES.recovery
      ? required(values.anomalySlug)
      : undefined,
  notes: (values) =>
    values.notes.trim().length > NOTES_MAX ? 'notesTooLong' : undefined
};

function errorsOf(
  fields: Iterable<LogFormField>,
  values: LogFormValues,
  context: LogFormContext
): LogFormErrors {
  const errors: LogFormErrors = {};
  for (const field of fields) {
    const error = RULES[field](values, context);
    if (error !== undefined) errors[field] = error;
  }
  return errors;
}

export function validateLogForm(
  values: LogFormValues,
  context: LogFormContext
): LogFormErrors {
  return errorsOf(visibleLogFields(values), values, context);
}

export function validateWork(
  type: RecordableLogType,
  values: LogFormValues,
  today: string
): LogFormErrors {
  return errorsOf(workFieldsOf(type), values, { today });
}
