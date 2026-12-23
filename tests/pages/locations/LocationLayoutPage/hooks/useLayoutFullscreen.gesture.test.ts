import { act, fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useLayoutFullscreen } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutFullscreen';

function openFullscreen(isGestureActive: boolean) {
  const target = { current: document.createElement('main') };
  const { result, rerender } = renderHook(
    ({ isActive }) => useLayoutFullscreen(target, isActive),
    { initialProps: { isActive: false } }
  );
  act(() => result.current.enterFullscreen());
  rerender({ isActive: isGestureActive });
  return result;
}

describe('useLayoutFullscreen with a gesture', () => {
  it('stays on Escape while a gesture is in progress', () => {
    const fullscreen = openFullscreen(true);

    const isUnhandled = fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(isUnhandled).toBe(true);
    expect(fullscreen.current.isFullscreen).toBe(true);
  });

  it('leaves on Escape without a gesture', () => {
    const fullscreen = openFullscreen(false);

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(fullscreen.current.isFullscreen).toBe(false);
  });

  it('leaves with the browser even while a gesture is in progress', () => {
    const fullscreen = openFullscreen(true);
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: null
    });

    fireEvent(document, new Event('fullscreenchange'));
    Reflect.deleteProperty(document, 'fullscreenElement');

    expect(fullscreen.current.isFullscreen).toBe(false);
  });
});
