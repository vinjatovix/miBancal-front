import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useTransplantView } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useTransplantView';

const START = { zoom: 1, panX: 10, panY: 20 };
const FRAMED = { zoom: 3, panX: -40, panY: 5 };

function setup() {
  const animateTo = vi.fn();
  const onFitToView = vi.fn();
  const { result, rerender } = renderHook(
    (coordinates: typeof START) =>
      useTransplantView({
        viewport: { ...coordinates, animateTo },
        onFitToView
      }),
    { initialProps: START }
  );
  return { result, rerender, animateTo, onFitToView };
}

describe('useTransplantView', () => {
  it('frames the requested bed', () => {
    const { result, onFitToView } = setup();

    act(() => result.current.frame('bed-1'));

    expect(onFitToView.mock.calls).toEqual([[['bed-1']]]);
  });

  it('goes back to the view before the first of two frames', () => {
    const { result, rerender, animateTo } = setup();
    act(() => result.current.frame('bed-1'));
    rerender(FRAMED);
    act(() => result.current.frame('bed-2'));

    act(() => result.current.restore());

    expect(animateTo.mock.calls).toEqual([[START]]);
  });

  it('moves nothing without a frame', () => {
    const { result, animateTo } = setup();

    act(() => result.current.restore());

    expect(animateTo).not.toHaveBeenCalled();
  });

  it('restores only once', () => {
    const { result, animateTo } = setup();
    act(() => result.current.frame('bed-1'));

    act(() => result.current.restore());
    act(() => result.current.restore());

    expect(animateTo).toHaveBeenCalledTimes(1);
  });

  it('forgets the saved view when another transplant begins', () => {
    const { result, animateTo } = setup();
    act(() => result.current.frame('bed-1'));

    act(() => result.current.begin());
    act(() => result.current.restore());

    expect(animateTo).not.toHaveBeenCalled();
  });
});
