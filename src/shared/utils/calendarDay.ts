const MILLISECONDS_PER_DAY = 86_400_000;
const EARLIEST_ZONE_OFFSET_MS = 14 * 60 * 60 * 1000;
const SUNDAY_UTC_DAY = 0;
const ISO_SUNDAY = 7;

const DAY_MONTH_FORMAT = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC'
});

const DAY_MONTH_YEAR_FORMAT = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC'
});

const WEEKDAY_DAY_MONTH_FORMAT = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC'
});

const WEEKDAY_DAY_MONTH_YEAR_FORMAT = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC'
});

const CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

interface CalendarDayParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

function parseCalendarDay(date: string): CalendarDayParts {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
}

function toUtcTime({ year, month, day }: CalendarDayParts): number {
  return Date.UTC(year, month - 1, day);
}

export function calendarDaysBetween(from: string, to: string): number {
  const difference =
    toUtcTime(parseCalendarDay(to)) - toUtcTime(parseCalendarDay(from));
  return Math.round(difference / MILLISECONDS_PER_DAY);
}

export function formatCalendarDay(date: string, referenceDate: string): string {
  const parts = parseCalendarDay(date);
  const time = toUtcTime(parts);
  if (Number.isNaN(time)) return date;
  const format =
    parts.year === parseCalendarDay(referenceDate).year
      ? DAY_MONTH_FORMAT
      : DAY_MONTH_YEAR_FORMAT;
  return format.format(time);
}

export function formatCalendarDayWithYear(date: string): string {
  const time = toUtcTime(parseCalendarDay(date));
  return Number.isNaN(time) ? date : DAY_MONTH_YEAR_FORMAT.format(time);
}

export function formatCalendarDayLong(
  date: string,
  referenceDate: string
): string {
  const parts = parseCalendarDay(date);
  const time = toUtcTime(parts);
  if (Number.isNaN(time)) return date;
  const format =
    parts.year === parseCalendarDay(referenceDate).year
      ? WEEKDAY_DAY_MONTH_FORMAT
      : WEEKDAY_DAY_MONTH_YEAR_FORMAT;
  return format.format(time);
}

export function isCalendarDate(value: string): boolean {
  if (!CALENDAR_DATE_PATTERN.test(value)) return false;
  const parts = parseCalendarDay(value);
  const roundTrip = new Date(toUtcTime(parts));
  return (
    roundTrip.getUTCFullYear() === parts.year &&
    roundTrip.getUTCMonth() === parts.month - 1 &&
    roundTrip.getUTCDate() === parts.day
  );
}

export function calendarDayOfMonth(date: string): number {
  const parts = parseCalendarDay(date);
  return Number.isNaN(toUtcTime(parts)) ? Number.NaN : parts.day;
}

export function calendarIsoWeekday(date: string): number {
  const time = toUtcTime(parseCalendarDay(date));
  if (Number.isNaN(time)) return Number.NaN;
  const weekday = new Date(time).getUTCDay();
  return weekday === SUNDAY_UTC_DAY ? ISO_SUNDAY : weekday;
}

export function latestDayOnEarth(instant: string): string | undefined {
  const time = new Date(instant).getTime() + EARLIEST_ZONE_OFFSET_MS;
  return Number.isNaN(time)
    ? undefined
    : new Date(time).toISOString().slice(0, 10);
}

export function hasDayStartedOnEarth(day: string): boolean {
  const latestDay = latestDayOnEarth(new Date().toISOString());
  return isCalendarDate(day) && latestDay !== undefined && day <= latestDay;
}
