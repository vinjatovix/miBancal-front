import {
  shiftCalendarDate,
  todayCalendarDate
} from '../../../src/shared/utils/todayCalendarDate';

describe('todayCalendarDate', () => {
  it.each([
    [new Date(2026, 2, 5, 23, 59), '2026-03-05'],
    [new Date(2026, 11, 31, 0, 0), '2026-12-31']
  ])('formats the local calendar day of %s as %s', (now, expected) => {
    expect(todayCalendarDate(now)).toBe(expected);
  });
});

describe('shiftCalendarDate', () => {
  it.each([
    ['2026-12-29', -6, '2026-12-23'],
    ['2026-12-29', 0, '2026-12-29'],
    ['2026-03-01', -6, '2026-02-23'],
    ['2026-01-01', -1, '2025-12-31'],
    ['2026-12-31', 1, '2027-01-01']
  ])('shifts %s by %i day(s) to %s', (date, days, expected) => {
    expect(shiftCalendarDate(date, days)).toBe(expected);
  });
});
