import { todayCalendarDate } from '../../../src/shared/utils/todayCalendarDate';

describe('todayCalendarDate', () => {
  it.each([
    [new Date(2026, 2, 5, 23, 59), '2026-03-05'],
    [new Date(2026, 11, 31, 0, 0), '2026-12-31']
  ])('formats the local calendar day of %s as %s', (now, expected) => {
    expect(todayCalendarDate(now)).toBe(expected);
  });
});
