import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { formatCalendarDay } from '../../../shared/utils/calendarDay';
import { mapErrorTexts } from '../../../shared/utils/mapErrorTexts';
import type { LogFormField } from './logForm';
import type {
  LogClientError,
  LogFieldError,
  LogFormErrors
} from './validateLogForm';

const REQUIRED_KEYS: Partial<Record<LogFormField, I18nKey>> = {
  bedId: 'cultivationLog.form.errors.bedId',
  plantInstanceId: 'cultivationLog.form.errors.plantInstanceId',
  cropKey: 'cultivationLog.form.errors.cropKey',
  plantInstanceIds: 'cultivationLog.form.errors.plantInstanceIds',
  type: 'cultivationLog.form.errors.type',
  date: 'cultivationLog.form.errors.date',
  plantId: 'cultivationLog.form.errors.plantId',
  product: 'cultivationLog.form.errors.product',
  method: 'cultivationLog.form.errors.method',
  target: 'cultivationLog.form.errors.target',
  anomalySlug: 'cultivationLog.form.errors.anomalySlug'
};

const CLIENT_KEYS: Record<Exclude<LogClientError, 'required'>, I18nKey> = {
  invalidDate: 'cultivationLog.form.errors.invalidDate',
  futureDate: 'cultivationLog.form.errors.futureDate',
  invalidQuantity: 'cultivationLog.form.errors.invalidQuantity',
  thousandsSeparator: 'cultivationLog.form.errors.thousandsSeparator',
  productNameTooLong: 'cultivationLog.form.errors.productNameTooLong',
  notesTooLong: 'cultivationLog.form.errors.notesTooLong',
  emptyCropSet: 'cultivationLog.form.errors.emptyCropSet',
  cropSetTooLarge: 'cultivationLog.form.errors.cropSetTooLarge',
  cropInactiveOnDate: 'cultivationLog.form.errors.cropInactiveOnDate',
  harvestSpeciesMismatch: 'cultivationLog.form.errors.harvestSpeciesMismatch'
};

export function logFieldErrorText(
  field: LogFormField,
  error: LogFieldError,
  today: string
): string {
  if (typeof error === 'object') {
    return 'server' in error
      ? error.server
      : t('cultivationLog.form.errors.cropGone', {
          date: formatCalendarDay(error.cropGoneAfter, today)
        });
  }
  if (error !== 'required') return t(CLIENT_KEYS[error]);
  return t(REQUIRED_KEYS[field] ?? 'cultivationLog.picker.choose');
}

export type LogFormErrorTexts = Partial<Record<LogFormField, string>>;

export function logFormErrorTexts(
  errors: LogFormErrors,
  today: string
): LogFormErrorTexts {
  return mapErrorTexts(errors, (field, error) =>
    logFieldErrorText(field, error, today)
  );
}
