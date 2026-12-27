import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useIsSplitView } from '../../../../src/pages/journal/hooks/useIsSplitView';

const SPLIT_QUERY = '(min-width: 768px)';

function mockWidth(isWide: boolean) {
  const listeners = new Set<() => void>();
  const media = { matches: isWide };
  const original = window.matchMedia;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      return query === SPLIT_QUERY && media.matches;
    },
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: (_type: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.delete(listener),
    dispatchEvent: vi.fn()
  }));
  return {
    resize(next: boolean) {
      media.matches = next;
      listeners.forEach((listener) => listener());
    },
    restore() {
      window.matchMedia = original;
    }
  };
}

let width: ReturnType<typeof mockWidth> | undefined;

afterEach(() => {
  width?.restore();
  width = undefined;
});

describe('useIsSplitView', () => {
  it('returns the split view from the first render on a wide window', () => {
    width = mockWidth(true);
    const layouts: string[] = [];

    renderHook(() => {
      const layout = useIsSplitView();
      layouts.push(layout);
      return layout;
    });

    expect(layouts[0]).toBe('split');
  });

  it('returns the tabs on a narrow window', () => {
    width = mockWidth(false);

    const { result } = renderHook(() => useIsSplitView());

    expect(result.current).toBe('tabs');
  });

  it('follows the changes of the window width', () => {
    width = mockWidth(false);
    const { result } = renderHook(() => useIsSplitView());

    act(() => width?.resize(true));
    expect(result.current).toBe('split');

    act(() => width?.resize(false));
    expect(result.current).toBe('tabs');
  });
});
