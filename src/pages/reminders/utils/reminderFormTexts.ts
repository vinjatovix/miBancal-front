import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { formatCalendarDay } from '../../../shared/utils/calendarDay';
import { mapErrorTexts } from '../../../shared/utils/mapErrorTexts';
import type {
  ReminderFieldError,
  ReminderFormErrors,
  ReminderFormField
} from './reminderForm';
import { reminderTypeKey } from './reminderTexts';
import type { ReminderView } from './reminderView';

const REQUIRED_KEYS: Partial<Record<ReminderFormField, I18nKey>> = {
  bedId: 'reminder.form.errors.bedId',
  cropKey: 'reminder.form.errors.cropKey',
  plantInstanceId: 'reminder.form.errors.plantInstanceId',
  type: 'reminder.form.errors.type',
  scheduledDate: 'reminder.form.errors.scheduledDate'
};

export function fieldErrorText(
  field: ReminderFormField,
  error: ReminderFieldError
): string {
  if (typeof error === 'object') return error.server;
  if (error === 'invalidDate') return t('reminder.form.errors.invalidDate');
  if (error === 'notesTooLong') return t('reminder.form.errors.notesTooLong');
  const key = REQUIRED_KEYS[field];
  return key ? t(key) : t('reminder.form.choose');
}

export function reminderSubject(
  view: ReminderView,
  today: string
): { type: string; date: string } {
  return {
    type: t(reminderTypeKey(view.type)).toLocaleLowerCase('es'),
    date: formatCalendarDay(view.scheduledDate, today)
  };
}

export function typeLockText(view: ReminderView): string | undefined {
  if (view.isSystemMade) return t('reminder.form.typeLockedSystem');
  if (view.anomalySlug) return t('reminder.form.typeLockedAnomaly');
  return undefined;
}

export type ReminderFormErrorTexts = Partial<Record<ReminderFormField, string>>;

export function reminderFormErrorTexts(
  errors: ReminderFormErrors
): ReminderFormErrorTexts {
  return mapErrorTexts(errors, fieldErrorText);
}
