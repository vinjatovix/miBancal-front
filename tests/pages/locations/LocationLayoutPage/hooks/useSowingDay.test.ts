import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSowingDay } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useSowingDay';

const TODAY = '2026-12-25';
const TOMORROW = '2026-12-26';
const THREE_WEEKS_AGO = '2026-12-04';

function crossMidnight(): void {
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
}

describe('useSowingDay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 23, 59, 30));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('proposes today', () => {
    const { result } = renderHook(() => useSowingDay());

    expect(result.current).toMatchObject({
      sowingDay: TODAY,
      today: TODAY,
      isMissing: false
    });
  });

  it('keeps the chosen day', () => {
    const { result } = renderHook(() => useSowingDay());

    act(() => result.current.chooseSowingDay(THREE_WEEKS_AGO));

    expect(result.current).toMatchObject({
      sowingDay: THREE_WEEKS_AGO,
      isMissing: false
    });
  });

  it.each([
    ['an empty field', ''],
    ['a date that does not exist', '2026-02-30']
  ])('marks the day as missing with %s', (_label, day) => {
    const { result } = renderHook(() => useSowingDay());

    act(() => result.current.chooseSowingDay(day));

    expect(result.current).toMatchObject({ sowingDay: day, isMissing: true });
  });

  it('goes back to today on reset', () => {
    const { result } = renderHook(() => useSowingDay());
    act(() => result.current.chooseSowingDay(''));

    act(() => result.current.reset());

    expect(result.current).toMatchObject({
      sowingDay: TODAY,
      isMissing: false
    });
  });

  it('moves to the new day at midnight when nobody touched the field', () => {
    const { result } = renderHook(() => useSowingDay());

    crossMidnight();

    expect(result.current.sowingDay).toBe(TOMORROW);
  });

  it('keeps a hand-picked day at midnight, even if it was today', () => {
    const { result } = renderHook(() => useSowingDay());
    act(() => result.current.chooseSowingDay(TODAY));

    crossMidnight();

    expect(result.current).toMatchObject({ sowingDay: TODAY, today: TOMORROW });
  });
});
