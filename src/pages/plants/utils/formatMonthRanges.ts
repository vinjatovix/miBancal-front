import { monthNames } from '../../../i18n/core/monthNames.ts';

const MONTHS_IN_YEAR = 12;
const RANGE_LIST = new Intl.ListFormat('es', { type: 'conjunction' });

function previousMonth(month: number): number {
  return month === 1 ? MONTHS_IN_YEAR : month - 1;
}

function nextMonth(month: number): number {
  return (month % MONTHS_IN_YEAR) + 1;
}

export function formatMonthRanges(months: readonly number[]): string {
  const names = new Map(
    monthNames().map(({ displayMonth, long }) => [displayMonth, long])
  );
  const included = new Set(months.filter((month) => names.has(month)));
  const nameOf = (month: number) => names.get(month) ?? '';

  if (included.size === MONTHS_IN_YEAR) {
    return `${nameOf(1)}-${nameOf(MONTHS_IN_YEAR)}`;
  }

  const ranges = [...included]
    .filter((month) => !included.has(previousMonth(month)))
    .sort((left, right) => left - right)
    .map((start) => {
      let end = start;
      while (included.has(nextMonth(end))) end = nextMonth(end);
      return start === end ? nameOf(start) : `${nameOf(start)}-${nameOf(end)}`;
    });

  return RANGE_LIST.format(ranges);
}
