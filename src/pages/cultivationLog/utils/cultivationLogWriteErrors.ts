import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { ApiError } from '../../../shared/errors/ApiError';
import { NetworkError } from '../../../shared/errors/NetworkError';
import type { LogScope } from '../../../types/CultivationLog/cultivationLogValues';
import type { LogFormField } from './logForm';
import type { LogFormErrors } from './validateLogForm';

export const LOG_WRITE_FAILURE_KINDS = {
  invalid: 'invalid',
  missing: 'missing',
  conflict: 'conflict',
  session: 'session',
  unconfirmed: 'unconfirmed',
  failed: 'failed'
} as const;

export type LogWriteFailureKind =
  (typeof LOG_WRITE_FAILURE_KINDS)[keyof typeof LOG_WRITE_FAILURE_KINDS];

export type MissingLogPlace = 'bedId' | 'plantInstanceId' | 'cropKey';

export type LogWriteFailure =
  | {
      readonly kind: typeof LOG_WRITE_FAILURE_KINDS.invalid;
      readonly errors: LogFormErrors;
    }
  | {
      readonly kind: typeof LOG_WRITE_FAILURE_KINDS.missing;
      readonly field: MissingLogPlace;
    }
  | { readonly kind: typeof LOG_WRITE_FAILURE_KINDS.conflict }
  | { readonly kind: typeof LOG_WRITE_FAILURE_KINDS.session }
  | { readonly kind: typeof LOG_WRITE_FAILURE_KINDS.unconfirmed }
  | { readonly kind: typeof LOG_WRITE_FAILURE_KINDS.failed };

const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const NOT_FOUND = 404;
const CONFLICT = 409;
const FIRST_SERVER_ERROR = 500;

const QUANTITY_TEXT: I18nKey = 'cultivationLog.form.serverErrors.quantity';

interface ServerKeyRule {
  readonly field: LogFormField;
  readonly text: I18nKey;
}

const EXACT_KEYS: Readonly<Record<string, ServerKeyRule>> = {
  scope: { field: 'bedId', text: 'cultivationLog.form.serverErrors.bedId' },
  bedId: { field: 'bedId', text: 'cultivationLog.form.serverErrors.bedId' },
  plantInstanceId: {
    field: 'plantInstanceId',
    text: 'cultivationLog.form.serverErrors.plantInstanceId'
  },
  plantId: {
    field: 'plantId',
    text: 'cultivationLog.form.serverErrors.plantId'
  },
  type: { field: 'type', text: 'cultivationLog.form.serverErrors.type' },
  date: { field: 'date', text: 'cultivationLog.form.serverErrors.date' },
  notes: { field: 'notes', text: 'cultivationLog.form.serverErrors.notes' },
  'details.amountLiters': { field: 'liters', text: QUANTITY_TEXT },
  'details.yieldGrams': { field: 'grams', text: QUANTITY_TEXT },
  'details.method': {
    field: 'method',
    text: 'cultivationLog.form.serverErrors.method'
  },
  'details.kind': {
    field: 'kind',
    text: 'cultivationLog.form.serverErrors.kind'
  },
  'details.intensity': {
    field: 'intensity',
    text: 'cultivationLog.form.serverErrors.intensity'
  },
  'details.target': {
    field: 'target',
    text: 'cultivationLog.form.serverErrors.target'
  },
  'details.anomalySlug': {
    field: 'anomalySlug',
    text: 'cultivationLog.form.serverErrors.anomalySlug'
  }
};

const PARENT_KEYS: Readonly<Record<string, ServerKeyRule>> = {
  plantInstanceIds: {
    field: 'cropKey',
    text: 'cultivationLog.form.serverErrors.plantInstanceIds'
  },
  'details.product': {
    field: 'product',
    text: 'cultivationLog.form.serverErrors.product'
  },
  'details.amount': { field: 'amount', text: QUANTITY_TEXT },
  'details.concentration': { field: 'concentration', text: QUANTITY_TEXT }
};

const CROP_DATE_RULE: ServerKeyRule = {
  field: 'date',
  text: 'cultivationLog.form.serverErrors.cropDate'
};

function parentRuleOf(key: string): ServerKeyRule | undefined {
  const parent = Object.keys(PARENT_KEYS).find(
    (candidate) => key === candidate || key.startsWith(`${candidate}.`)
  );
  return parent === undefined ? undefined : PARENT_KEYS[parent];
}

function ruleOf(key: string, scope: LogScope): ServerKeyRule | undefined {
  if (key === 'date' && scope === 'instance') return CROP_DATE_RULE;
  return Object.hasOwn(EXACT_KEYS, key) ? EXACT_KEYS[key] : parentRuleOf(key);
}

function fieldErrorsOf(
  serverErrors: Readonly<Record<string, string>>,
  scope: LogScope
): LogFormErrors {
  const errors: LogFormErrors = {};
  for (const key of Object.keys(serverErrors)) {
    const rule = ruleOf(key, scope);
    if (rule) errors[rule.field] = { server: t(rule.text) };
  }
  return errors;
}

function resolveMissingField(scope: LogScope): MissingLogPlace {
  if (scope === 'bed') {
    return 'bedId';
  }
  if (scope === 'crops') {
    return 'cropKey';
  }
  return 'plantInstanceId';
}

function apiFailureOf(error: ApiError, scope: LogScope): LogWriteFailure {
  switch (error.status) {
    case BAD_REQUEST:
      return {
        kind: LOG_WRITE_FAILURE_KINDS.invalid,
        errors: fieldErrorsOf(error.errors ?? {}, scope)
      };
    case UNAUTHORIZED:
      return { kind: LOG_WRITE_FAILURE_KINDS.session };
    case NOT_FOUND:
      return {
        kind: LOG_WRITE_FAILURE_KINDS.missing,
        field: resolveMissingField(scope)
      };
    case CONFLICT:
      return { kind: LOG_WRITE_FAILURE_KINDS.conflict };
    default:
      return {
        kind:
          error.status >= FIRST_SERVER_ERROR
            ? LOG_WRITE_FAILURE_KINDS.unconfirmed
            : LOG_WRITE_FAILURE_KINDS.failed
      };
  }
}

export function mapCultivationLogWriteError(
  error: unknown,
  scope: LogScope
): LogWriteFailure {
  if (error instanceof ApiError) return apiFailureOf(error, scope);
  if (error instanceof NetworkError)
    return { kind: LOG_WRITE_FAILURE_KINDS.unconfirmed };
  return { kind: LOG_WRITE_FAILURE_KINDS.failed };
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.status === NOT_FOUND;
}

export function isConflictError(error: unknown): boolean {
  return error instanceof ApiError && error.status === CONFLICT;
}
