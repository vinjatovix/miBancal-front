import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useLayoutAddPanel } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutAddPanel';

describe('useLayoutAddPanel', () => {
  it('initializes with panel as null', () => {
    const { result } = renderHook(() => useLayoutAddPanel());

    expect(result.current.panel).toBeNull();
  });

  it('sets panel when open is called', () => {
    const { result } = renderHook(() => useLayoutAddPanel());

    act(() => {
      result.current.open('container');
    });

    expect(result.current.panel).toBe('container');
  });

  it('ignores subsequent open calls when panel is already open', () => {
    const { result } = renderHook(() => useLayoutAddPanel());

    act(() => {
      result.current.open('container');
    });
    act(() => {
      result.current.open('greenhouse');
    });

    expect(result.current.panel).toBe('container');
  });

  it('resets panel to null and focuses trigger on close', () => {
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback: FrameRequestCallback) => {
        callback(0);
        return 1;
      });
    const button = document.createElement('button');
    const focusSpy = vi.spyOn(button, 'focus');
    const { result } = renderHook(() => useLayoutAddPanel());

    act(() => {
      result.current.open('bed');
      result.current.triggerRef.current = button;
    });
    act(() => {
      result.current.close();
    });

    expect(result.current.panel).toBeNull();
    expect(focusSpy).toHaveBeenCalledTimes(1);
    rafSpy.mockRestore();
  });

  it('does not throw on close when triggerRef is null', () => {
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback: FrameRequestCallback) => {
        callback(0);
        return 1;
      });
    const { result } = renderHook(() => useLayoutAddPanel());

    act(() => {
      result.current.open('bed');
      result.current.triggerRef.current = null;
    });

    expect(() => {
      act(() => {
        result.current.close();
      });
    }).not.toThrow();
    rafSpy.mockRestore();
  });
});
