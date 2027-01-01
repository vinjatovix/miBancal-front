import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../types/CultivationLog/CultivationLogRequest';
import {
  RECORD_OUTCOME_STATUSES,
  RECORDED_CHECK_STATUSES,
  type RecordedCheck,
  type RecordOutcome
} from '../hooks/useCultivationLogMutations';
import {
  LOG_WRITE_FAILURE_KINDS,
  mapCultivationLogWriteError,
  type LogWriteFailure,
  type MissingLogPlace
} from './cultivationLogWriteErrors';
import { LOG_FORM_FIELDS } from './logForm';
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
  return (
    failure.kind === LOG_WRITE_FAILURE_KINDS.invalid ||
    failure.kind === LOG_WRITE_FAILURE_KINDS.missing
  );
}

async function resultOfRejection(
  request: RecordCultivationLogEntryRequest,
  failure: LogWriteFailure,
  { verify }: LogSaveActions
): Promise<LogSaveAttempt> {
  const check = await verify(request);
  if (check.status === RECORDED_CHECK_STATUSES.same) {
    return {
      result: { status: RECORD_OUTCOME_STATUSES.saved, entry: check.entry },
      isUnconfirmed: false
    };
  }
  if (check.status === RECORDED_CHECK_STATUSES.different) {
    return {
      result: { status: RECORD_OUTCOME_STATUSES.recordedWithOtherData },
      isUnconfirmed: false
    };
  }
  return {
    result: failed(failure),
    isUnconfirmed: check.status === RECORDED_CHECK_STATUSES.unknown
  };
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
      isUnconfirmed:
        result.status === RECORD_OUTCOME_STATUSES.unverified && wasUnconfirmed
    };
  } catch (error) {
    const failure = mapCultivationLogWriteError(error, request);
    if (failure.kind === LOG_WRITE_FAILURE_KINDS.unconfirmed) {
      return { result: failed(failure), isUnconfirmed: true };
    }
    if (wasUnconfirmed && isRejection(failure)) {
      return resultOfRejection(request, failure, actions);
    }
    return { result: failed(failure), isUnconfirmed: wasUnconfirmed };
  }
}

function fieldNamesOf(errors: LogFormErrors): string {
  const names = LOG_FORM_FIELDS.filter(
    (field) => errors[field] !== undefined
  ).map((field) => t(`cultivationLog.form.fieldNames.${field}`));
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
    case LOG_WRITE_FAILURE_KINDS.invalid:
      return feedbackOfInvalid(failure.errors);
    case LOG_WRITE_FAILURE_KINDS.missing: {
      const text = t(MISSING_PLACE_TEXT[failure.field]);
      return { errors: { [failure.field]: { server: text } }, toast: text };
    }
    case LOG_WRITE_FAILURE_KINDS.unconfirmed:
      return { toast: t('cultivationLog.toast.unconfirmed') };
    case LOG_WRITE_FAILURE_KINDS.session:
      return {};
    default:
      return { toast: t('cultivationLog.toast.recordError') };
  }
}

function feedbackOfUnsaved(
  result: Exclude<
    LogSaveResult,
    { readonly status: typeof RECORD_OUTCOME_STATUSES.saved }
  >
): LogSaveFeedback {
  switch (result.status) {
    case RECORD_OUTCOME_STATUSES.recordedWithOtherData:
      return { toast: t('cultivationLog.toast.recordedWithOtherData') };
    case RECORD_OUTCOME_STATUSES.idTaken:
      return { toast: t('cultivationLog.toast.idTaken'), renewsId: true };
    case RECORD_OUTCOME_STATUSES.unverified:
      return { toast: t('cultivationLog.toast.idTaken') };
    default:
      return feedbackOfFailure(result.failure);
  }
}

export function effectOfSave(result: LogSaveResult): LogSaveEffect {
  if (result.status === RECORD_OUTCOME_STATUSES.saved)
    return { kind: 'saved', entry: result.entry };
  return { kind: 'editing', ...feedbackOfUnsaved(result) };
}
