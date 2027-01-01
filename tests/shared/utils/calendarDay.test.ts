import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  calendarDayOfMonth,
  calendarDaysBetween,
  calendarIsoWeekday,
  formatCalendarDay,
  formatCalendarDayLong,
  formatCalendarDayWithYear,
  hasDayStartedOnEarth,
  isCalendarDate,
  latestDayOnEarth
} from '../../../src/shared/utils/calendarDay';

const EXTREME_TIME_ZONES = ['Pacific/Kiritimati', 'Pacific/Pago_Pago'];

const AGENDA_TIME_ZONES = [
  'UTC',
  'Europe/Madrid',
  'America/Los_Angeles',
  'Pacific/Auckland'
];

describe('formatCalendarDayWithYear', () => {
  it('always names the year', () => {
    expect(formatCalendarDayWithYear('2026-05-12')).toBe('12 de mayo de 2026');
  });

  it('leaves an unreadable day as it is', () => {
    expect(formatCalendarDayWithYear('unknown')).toBe('unknown');
  });
});

describe('calendarDaysBetween', () => {
  it.each([
    ['2026-12-06', '2026-12-06', 0],
    ['2026-12-06', '2026-12-07', 1],
    ['2026-12-06', '2026-12-05', -1],
    ['2026-11-30', '2026-12-01', 1],
    ['2026-12-31', '2027-01-01', 1],
    ['2028-02-28', '2028-03-01', 2],
    ['2027-02-28', '2027-03-01', 1],
    ['2026-12-06', '2027-01-03', 28]
  ])('counts the days from %s to %s', (from, to, expected) => {
    expect(calendarDaysBetween(from, to)).toBe(expected);
  });

  it('is not a number when a day is not a calendar day', () => {
    expect(calendarDaysBetween('2026-12-06', '2026-12-06T00:00:00Z')).toBeNaN();
  });
});

describe('calendarDayOfMonth', () => {
  it.each([
    ['2026-12-06', 6],
    ['2026-12-31', 31],
    ['2027-01-01', 1],
    ['2028-02-29', 29]
  ])('reads the day of the month of %s', (date, expected) => {
    expect(calendarDayOfMonth(date)).toBe(expected);
  });

  it('is not a number when the value is not a calendar day', () => {
    expect(calendarDayOfMonth('2026-12-06T00:00:00Z')).toBeNaN();
  });
});

describe('calendarIsoWeekday', () => {
  it.each([
    ['2026-11-30', 1],
    ['2026-12-03', 4],
    ['2026-12-06', 7],
    ['2027-01-01', 5],
    ['2028-02-29', 2]
  ])('reads the weekday of %s counting Monday as 1', (date, expected) => {
    expect(calendarIsoWeekday(date)).toBe(expected);
  });

  it('is not a number when the value is not a calendar day', () => {
    expect(calendarIsoWeekday('2026-12-06T00:00:00Z')).toBeNaN();
  });
});

describe('formatCalendarDay', () => {
  it('omits the year when it matches the reference date', () => {
    expect(formatCalendarDay('2026-12-06', '2026-12-06')).toBe(
      '6 de diciembre'
    );
  });

  it('adds the year when it differs from the reference date', () => {
    expect(formatCalendarDay('2027-01-03', '2026-12-06')).toBe(
      '3 de enero de 2027'
    );
  });

  it.each(['sin fecha', '2026-12-06T00:00:00Z'])(
    'returns "%s" unchanged instead of throwing when it is not a calendar day',
    (date) => {
      expect(formatCalendarDay(date, '2026-12-06')).toBe(date);
    }
  );
});

describe.each(EXTREME_TIME_ZONES)('calendar days in %s', (timeZone) => {
  let previousTimeZone: string | undefined;

  beforeEach(() => {
    previousTimeZone = process.env.TZ;
    process.env.TZ = timeZone;
    vi.resetModules();
  });

  afterEach(() => {
    if (previousTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimeZone;
  });

  it('formats the calendar day without shifting it when loaded in that zone', async () => {
    const { formatCalendarDay: formatInZone } =
      await import('../../../src/shared/utils/calendarDay');

    expect(formatInZone('2026-12-06', '2026-12-06')).toBe('6 de diciembre');
    expect(formatInZone('2027-01-03', '2026-12-06')).toBe('3 de enero de 2027');
  });

  it.each([
    ['2026-12-06', 6],
    ['2026-12-31', 31],
    ['2027-01-01', 1],
    ['2028-02-29', 29]
  ])(
    'reads the day of the month of %s without shifting it when loaded in that zone',
    async (date, expected) => {
      const { calendarDayOfMonth: dayOfMonthInZone } =
        await import('../../../src/shared/utils/calendarDay');

      expect(dayOfMonthInZone(date)).toBe(expected);
    }
  );

  it.each([
    ['2026-11-30', 1],
    ['2026-12-06', 7],
    ['2027-01-01', 5]
  ])(
    'reads the weekday of %s without shifting it when loaded in that zone',
    async (date, expected) => {
      const { calendarIsoWeekday: weekdayInZone } =
        await import('../../../src/shared/utils/calendarDay');

      expect(weekdayInZone(date)).toBe(expected);
    }
  );
});

describe('formatCalendarDayLong', () => {
  it('names the weekday, day and month in the reference year', () => {
    expect(formatCalendarDayLong('2026-12-10', '2026-12-09')).toBe(
      'jueves, 10 de diciembre'
    );
  });

  it('adds the year when it differs from the reference year', () => {
    expect(formatCalendarDayLong('2027-01-04', '2026-12-09')).toBe(
      'lunes, 4 de enero de 2027'
    );
  });

  it.each(['sin fecha', '2026-12-10T00:00:00Z'])(
    'returns "%s" unchanged when it is not a calendar day',
    (date) => {
      expect(formatCalendarDayLong(date, '2026-12-09')).toBe(date);
    }
  );
});

describe('isCalendarDate', () => {
  it.each(['2026-02-28', '2028-02-29', '2026-12-10'])(
    'accepts the calendar day %s',
    (value) => {
      expect(isCalendarDate(value)).toBe(true);
    }
  );

  it.each([
    '2026-02-30',
    '2027-02-29',
    '2026-13-01',
    '2026-00-10',
    '2026-1-01',
    '',
    'abc',
    '2026-12-10T00:00'
  ])('rejects "%s"', (value) => {
    expect(isCalendarDate(value)).toBe(false);
  });
});

describe.each(AGENDA_TIME_ZONES)('agenda calendar days in %s', (timeZone) => {
  let previousTimeZone: string | undefined;

  beforeEach(() => {
    previousTimeZone = process.env.TZ;
    process.env.TZ = timeZone;
    vi.resetModules();
  });

  afterEach(() => {
    if (previousTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimeZone;
  });

  it('formats the long day without shifting it', async () => {
    const { formatCalendarDayLong: formatInZone } =
      await import('../../../src/shared/utils/calendarDay');

    expect(formatInZone('2026-12-10', '2026-12-09')).toBe(
      'jueves, 10 de diciembre'
    );
    expect(formatInZone('2027-01-01', '2026-12-09')).toBe(
      'viernes, 1 de enero de 2027'
    );
  });

  it('validates calendar days without shifting them', async () => {
    const { isCalendarDate: isCalendarDateInZone } =
      await import('../../../src/shared/utils/calendarDay');

    expect(isCalendarDateInZone('2026-12-31')).toBe(true);
    expect(isCalendarDateInZone('2026-02-29')).toBe(false);
  });
});

describe('hasDayStartedOnEarth', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['2026-12-31T10:30:00Z', '2027-01-01', true],
    ['2026-12-31T10:30:00Z', '2027-01-02', false],
    ['2026-12-31T09:30:00Z', '2027-01-01', false],
    ['2026-12-31T09:30:00Z', '2026-12-31', true]
  ])('at %s tells whether %s has started: %s', (now, day, expected) => {
    vi.setSystemTime(new Date(now));

    expect(hasDayStartedOnEarth(day)).toBe(expected);
  });

  it.each(['', 'yesterday'])('has not started the day "%s"', (day) => {
    vi.setSystemTime(new Date('2026-12-31T10:30:00Z'));

    expect(hasDayStartedOnEarth(day)).toBe(false);
  });
});

describe('latestDayOnEarth', () => {
  it.each([
    ['2026-07-10T09:59:59.999Z', '2026-07-10'],
    ['2026-07-10T10:00:00.000Z', '2026-07-11'],
    ['2026-12-31T23:00:00.000Z', '2027-01-01']
  ])('gives the day of %s in UTC+14', (instant, expected) => {
    expect(latestDayOnEarth(instant)).toBe(expected);
  });

  it('gives no day for an instant that is not a date', () => {
    expect(latestDayOnEarth('yesterday')).toBeUndefined();
  });
});
