import { isCalendarDate } from '../../../shared/utils/calendarDay';
import { parseQuantity } from '../../../shared/utils/parseQuantity';
import {
  visibleLogFields,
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
  | 'notesTooLong';

export type LogFieldError =
  | LogClientError
  | { readonly cropGoneAfter: string }
  | { readonly server: string };

export type LogFormErrors = Partial<Record<LogFormField, LogFieldError>>;

export interface LogFormContext {
  readonly today: string;
  readonly lastKnownDay?: string;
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
    scope === 'instance' && lastKnownDay !== undefined && date > lastKnownDay;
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

const RULES: Readonly<Record<LogFormField, Rule>> = {
  bedId: (values) => required(values.bedId),
  plantInstanceId: (values) => required(values.plantInstanceId),
  type: (values) => required(values.type),
  date: dateError,
  plantId: (values) =>
    values.type === 'harvest' ? required(values.plantId) : undefined,
  liters: (values) => quantity(values.liters),
  grams: (values) => quantity(values.grams),
  product: productError,
  method: (values) => required(values.method),
  amount: (values) => quantity(values.amount),
  concentration: (values) => quantity(values.concentration),
  kind: () => undefined,
  intensity: () => undefined,
  target: (values) => required(values.target),
  anomalySlug: (values) =>
    values.type === 'recovery' ? required(values.anomalySlug) : undefined,
  notes: (values) =>
    values.notes.trim().length > NOTES_MAX ? 'notesTooLong' : undefined
};

export function validateLogForm(
  values: LogFormValues,
  context: LogFormContext
): LogFormErrors {
  const errors: LogFormErrors = {};
  for (const field of visibleLogFields(values)) {
    const error = RULES[field](values, context);
    if (error !== undefined) errors[field] = error;
  }
  return errors;
}
