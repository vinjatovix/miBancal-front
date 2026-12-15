import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  HISTORY_MAX_SPAN_DAYS,
  shiftCivilDate,
  toCivilDate,
  todayCivilDate,
  validateHistoryRange
} from '../../src/services/weatherQuery';

afterEach(() => {
  vi.useRealTimers();
});

function freezeToday(isoDate: string): void {
  vi.useFakeTimers();
  const [year, month, day] = isoDate.split('-').map(Number);
  vi.setSystemTime(new Date(year, month - 1, day, 12, 0, 0));
}

describe('validateHistoryRange', () => {
  it('accepts a valid past range', () => {
    freezeToday('2026-11-20');
    const range = { from: '2026-10-01', to: '2026-10-31' };

    const result = validateHistoryRange(range);

    expect(result.valid).toBe(true);
  });

  it('rejects a future to date', () => {
    freezeToday('2026-11-20');
    const range = { from: '2026-11-01', to: '2026-11-21' };

    const result = validateHistoryRange(range);

    expect(result.valid).toBe(false);
    expect(result.messageKey).toBe('weather.history.range_invalid_future');
  });

  it('rejects from date after to date', () => {
    freezeToday('2026-11-20');
    const range = { from: '2026-10-10', to: '2026-10-01' };

    const result = validateHistoryRange(range);

    expect(result.valid).toBe(false);
    expect(result.messageKey).toBe('weather.history.range_invalid_order');
  });

  it('rejects a span exceeding the maximum allowed days', () => {
    freezeToday('2026-12-31');
    const range = { from: '2024-01-01', to: '2026-01-01' };

    const result = validateHistoryRange(range);

    expect(result.valid).toBe(false);
    expect(result.messageKey).toBe('weather.history.range_invalid_span');
    expect(result.params).toEqual({ max: HISTORY_MAX_SPAN_DAYS });
  });

  it('accepts a span exactly equal to the maximum allowed days', () => {
    freezeToday('2026-12-31');
    const range = { from: '2025-12-30', to: '2026-12-31' };

    const result = validateHistoryRange(range);

    expect(result.valid).toBe(true);
  });
});

describe('civil date helpers', () => {
  it('formats Date instance to YYYY-MM-DD civil date string', () => {
    const date = new Date(2026, 4, 9, 14, 30);

    const result = toCivilDate(date);

    expect(result).toBe('2026-05-09');
  });

  it('returns current civil date in YYYY-MM-DD format', () => {
    freezeToday('2026-11-20');

    const result = todayCivilDate();

    expect(result).toBe('2026-11-20');
  });

  it.each([
    ['2026-11-20', 7, '2026-11-27'],
    ['2026-11-20', -7, '2026-11-13'],
    ['2026-10-31', 1, '2026-11-01'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-01-01', -1, '2025-12-31']
  ])(
    'shifts civil date %s by %i days to %s',
    (initialDate, deltaDays, expectedDate) => {
      const result = shiftCivilDate(initialDate, deltaDays);

      expect(result).toBe(expectedDate);
    }
  );
});
