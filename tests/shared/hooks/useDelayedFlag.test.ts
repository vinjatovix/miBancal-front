import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useDelayedFlag } from '../../../src/shared/hooks/useDelayedFlag';

const DELAY_MS = 400;

function renderFlag() {
  return renderHook(
    ({ isActive }: { readonly isActive: boolean }) =>
      useDelayedFlag(isActive, DELAY_MS),
    { initialProps: { isActive: true } }
  );
}

function wait(ms: number): void {
  act(() => vi.advanceTimersByTime(ms));
}

describe('useDelayedFlag', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('rises when the delay is over and not before', () => {
    const { result } = renderFlag();

    wait(DELAY_MS - 1);
    expect(result.current).toBe(false);
    wait(1);
    expect(result.current).toBe(true);
  });

  it('falls at once and counts the whole delay again', () => {
    const { result, rerender } = renderFlag();
    wait(DELAY_MS);

    rerender({ isActive: false });
    expect(result.current).toBe(false);

    rerender({ isActive: true });
    wait(DELAY_MS - 1);
    expect(result.current).toBe(false);
    wait(1);
    expect(result.current).toBe(true);
  });

  it('does not rise when it stops before the delay', () => {
    const { result, rerender } = renderFlag();
    wait(DELAY_MS - 1);

    rerender({ isActive: false });
    wait(DELAY_MS);

    expect(result.current).toBe(false);
  });
});
