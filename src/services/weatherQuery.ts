import type { I18nKey } from '../i18n/core/types';
import type { WeatherHistoryRange } from '../types/Weather/Weather';

export const HISTORY_MAX_SPAN_DAYS = 366;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface HistoryRangeValidation {
  readonly valid: boolean;
  readonly messageKey?: I18nKey;
  readonly params?: Record<string, number>;
}

function parseCivilDate(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day).getTime();
}

export function validateHistoryRange(
  range: WeatherHistoryRange
): HistoryRangeValidation {
  const fromTime = parseCivilDate(range.from);
  const toTime = parseCivilDate(range.to);
  const todayTime = parseCivilDate(todayCivilDate());

  if (toTime > todayTime) {
    return { valid: false, messageKey: 'weather.history.range_invalid_future' };
  }
  if (fromTime > toTime) {
    return { valid: false, messageKey: 'weather.history.range_invalid_order' };
  }
  const spanDays = Math.round((toTime - fromTime) / MS_PER_DAY);
  if (spanDays > HISTORY_MAX_SPAN_DAYS) {
    return {
      valid: false,
      messageKey: 'weather.history.range_invalid_span',
      params: { max: HISTORY_MAX_SPAN_DAYS }
    };
  }
  return { valid: true };
}

export function toCivilDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayCivilDate(): string {
  return toCivilDate(new Date());
}

export function shiftCivilDate(isoDate: string, deltaDays: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + deltaDays);
  return toCivilDate(date);
}
