import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../types/CultivationLog/CultivationLogRequest';
import type {
  RecordedCheck,
  RecordOutcome
} from '../hooks/useCultivationLogMutations';
import {
  mapCultivationLogWriteError,
  type LogWriteFailure,
  type MissingLogPlace
} from './cultivationLogWriteErrors';
import type { LogFormField } from './logForm';
import type { LogFormErrors } from './validateLogForm';

export interface LogSaveActions {
  readonly record: (
    request: RecordCultivationLogEntryRequest
  ) => Promise<RecordOutcome>;
  readonly verify: (
    request: RecordCultivationLogEntryRequest
  ) => Promise<RecordedCheck>;
}

export type LogSaveResult =
  | RecordOutcome
  | { readonly status: 'failed'; readonly failure: LogWriteFailure };

export interface LogSaveAttempt {
  readonly result: LogSaveResult;
  readonly isUnconfirmed: boolean;
}

export interface LogSaveFeedback {
  readonly errors?: LogFormErrors;
  readonly toast?: string;
  readonly renewsId?: boolean;
}

export type LogSaveEffect =
  | { readonly kind: 'saved'; readonly entry: CultivationLogEntry }
  | ({ readonly kind: 'editing' } & LogSaveFeedback);

const FIELD_ORDER: readonly LogFormField[] = [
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
  'target',
  'anomalySlug',
  'notes'
];

const MISSING_PLACE_TEXT: Readonly<Record<MissingLogPlace, I18nKey>> = {
  bedId: 'cultivationLog.toast.bedMissing',
  plantInstanceId: 'cultivationLog.toast.cropMissing',
  cropKey: 'cultivationLog.toast.cropMissing'
};

const FIELD_LIST = new Intl.ListFormat('es', {
  style: 'long',
  type: 'conjunction'
});

function failed(failure: LogWriteFailure): LogSaveResult {
  return { status: 'failed', failure };
}

function isRejection(failure: LogWriteFailure): boolean {
  return failure.kind === 'invalid' || failure.kind === 'missing';
}

async function resultOfRejection(
  request: RecordCultivationLogEntryRequest,
  failure: LogWriteFailure,
  { verify }: LogSaveActions
): Promise<LogSaveAttempt> {
  const check = await verify(request);
  if (check.status === 'same') {
    return {
      result: { status: 'saved', entry: check.entry },
      isUnconfirmed: false
    };
  }
  if (check.status === 'different') {
    return {
      result: { status: 'recordedWithOtherData' },
      isUnconfirmed: false
    };
  }
  return { result: failed(failure), isUnconfirmed: check.status === 'unknown' };
}

export async function saveLogEntry(
  request: RecordCultivationLogEntryRequest,
  actions: LogSaveActions,
  wasUnconfirmed: boolean
): Promise<LogSaveAttempt> {
  try {
    const result = await actions.record(request);
    return {
      result,
      isUnconfirmed: result.status === 'unverified' && wasUnconfirmed
    };
  } catch (error) {
    const failure = mapCultivationLogWriteError(error, request.scope);
    if (failure.kind === 'unconfirmed') {
      return { result: failed(failure), isUnconfirmed: true };
    }
    if (wasUnconfirmed && isRejection(failure)) {
      return resultOfRejection(request, failure, actions);
    }
    return { result: failed(failure), isUnconfirmed: wasUnconfirmed };
  }
}

function fieldNamesOf(errors: LogFormErrors): string {
  const names = FIELD_ORDER.filter((field) => errors[field] !== undefined).map(
    (field) => t(`cultivationLog.form.fieldNames.${field}`)
  );
  return FIELD_LIST.format(names);
}

function feedbackOfInvalid(errors: LogFormErrors): LogSaveFeedback {
  if (Object.keys(errors).length === 0) {
    return { toast: t('cultivationLog.toast.reviewData') };
  }
  return {
    errors,
    toast: t('cultivationLog.toast.reviewFields', {
      fields: fieldNamesOf(errors)
    })
  };
}

function feedbackOfFailure(failure: LogWriteFailure): LogSaveFeedback {
  switch (failure.kind) {
    case 'invalid':
      return feedbackOfInvalid(failure.errors);
    case 'missing': {
      const text = t(MISSING_PLACE_TEXT[failure.field]);
      return { errors: { [failure.field]: { server: text } }, toast: text };
    }
    case 'unconfirmed':
      return { toast: t('cultivationLog.toast.unconfirmed') };
    case 'session':
      return {};
    default:
      return { toast: t('cultivationLog.toast.recordError') };
  }
}

function feedbackOfUnsaved(
  result: Exclude<LogSaveResult, { readonly status: 'saved' }>
): LogSaveFeedback {
  switch (result.status) {
    case 'recordedWithOtherData':
      return { toast: t('cultivationLog.toast.recordedWithOtherData') };
    case 'idTaken':
      return { toast: t('cultivationLog.toast.idTaken'), renewsId: true };
    case 'unverified':
      return { toast: t('cultivationLog.toast.idTaken') };
    default:
      return feedbackOfFailure(result.failure);
  }
}

export function effectOfSave(result: LogSaveResult): LogSaveEffect {
  if (result.status === 'saved') return { kind: 'saved', entry: result.entry };
  return { kind: 'editing', ...feedbackOfUnsaved(result) };
}
