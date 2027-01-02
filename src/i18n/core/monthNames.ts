import { MONTH_KEYS } from '../../shared/constants/months.ts';
import { t } from './t.ts';

export interface MonthName {
  readonly displayMonth: number;
  readonly short: string;
  readonly long: string;
}

export function monthNames(): readonly MonthName[] {
  return MONTH_KEYS.map((key, index) => ({
    displayMonth: index + 1,
    short: t(`common.months.short.${key}`),
    long: t(`common.months.long.${key}`)
  }));
}
