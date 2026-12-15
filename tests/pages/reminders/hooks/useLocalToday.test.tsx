import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLocalToday } from '../../../../src/pages/reminders/hooks/useLocalToday';

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  setVisibility('visible');
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useLocalToday', () => {
  it('starts with the local calendar day', () => {
    vi.setSystemTime(new Date(2026, 11, 9, 10, 0));

    const { result } = renderHook(() => useLocalToday());

    expect(result.current).toBe('2026-12-09');
  });

  it('moves to the next day when the timer reaches local midnight', () => {
    vi.setSystemTime(new Date(2026, 11, 9, 23, 59, 30));
    const { result } = renderHook(() => useLocalToday());

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(result.current).toBe('2026-12-10');
  });

  it('recalculates the day when the page becomes visible again', () => {
    vi.setSystemTime(new Date(2026, 11, 9, 22, 0));
    const { result } = renderHook(() => useLocalToday());

    vi.setSystemTime(new Date(2026, 11, 11, 8, 0));
    act(() => {
      setVisibility('visible');
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current).toBe('2026-12-11');
  });

  it('ignores the page becoming hidden', () => {
    vi.setSystemTime(new Date(2026, 11, 9, 22, 0));
    const { result } = renderHook(() => useLocalToday());

    vi.setSystemTime(new Date(2026, 11, 11, 8, 0));
    act(() => {
      setVisibility('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current).toBe('2026-12-09');
  });

  it('removes its listener and timer on unmount', () => {
    vi.setSystemTime(new Date(2026, 11, 9, 22, 0));
    const removeListener = vi.spyOn(document, 'removeEventListener');
    const { unmount } = renderHook(() => useLocalToday());

    unmount();

    expect(removeListener).toHaveBeenCalledWith(
      'visibilitychange',
      expect.any(Function)
    );
    expect(vi.getTimerCount()).toBe(0);
  });
});
