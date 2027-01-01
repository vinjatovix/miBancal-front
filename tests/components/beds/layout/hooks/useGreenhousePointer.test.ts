import { act, renderHook } from '@testing-library/react';
import type { PointerEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useGreenhousePointer } from '../../../../../src/components/beds/layout/hooks/useGreenhousePointer';

function pointer(
  clientX: number,
  clientY: number,
  pointerType = 'mouse',
  button = 0
): PointerEvent<SVGElement> {
  return {
    clientX,
    clientY,
    pointerType,
    button,
    pointerId: 1,
    stopPropagation: vi.fn(),
    currentTarget: {
      setPointerCapture: vi.fn(),
      hasPointerCapture: () => true,
      releasePointerCapture: vi.fn()
    }
  } as unknown as PointerEvent<SVGElement>;
}

function setup(pxPerCm = 1) {
  const handlers = {
    onSelect: vi.fn(),
    onDragStart: vi.fn(),
    onDragMove: vi.fn(),
    onDragEnd: vi.fn()
  };
  const { result, rerender } = renderHook(
    ({ isLocked }) => useGreenhousePointer({ pxPerCm, isLocked, ...handlers }),
    { initialProps: { isLocked: false } }
  );
  return {
    pointer: result,
    setLocked: (isLocked: boolean) => rerender({ isLocked }),
    ...handlers
  };
}

describe('useGreenhousePointer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('selects on press, stops the event and captures the pointer', () => {
    const { pointer: hook, onSelect } = setup();
    const down = pointer(10, 10);
    act(() => hook.current.onPointerDown('gh', down));
    expect(onSelect).toHaveBeenCalledWith('gh');
    expect(down.stopPropagation).toHaveBeenCalled();
    expect(down.currentTarget.setPointerCapture).toHaveBeenCalledWith(1);
  });

  it('starts the drag once a mouse moves past the threshold and reports the whole distance', () => {
    const { pointer: hook, onDragStart, onDragMove } = setup(2);
    act(() => hook.current.onPointerDown('gh', pointer(10, 10)));
    act(() => hook.current.onPointerMove(pointer(12, 10)));
    expect(onDragStart).not.toHaveBeenCalled();
    act(() => hook.current.onPointerMove(pointer(30, 14)));
    expect(onDragStart).toHaveBeenCalledWith('gh', 'mouse');
    expect(onDragMove).toHaveBeenLastCalledWith(10, 2);
    act(() => hook.current.onPointerMove(pointer(34, 14)));
    expect(onDragMove).toHaveBeenLastCalledWith(2, 0);
  });

  it.each([
    ['held', () => vi.advanceTimersByTime(1000)],
    ['moved', () => undefined]
  ])('forgets a press %s after the plan was locked', (_how, wait) => {
    const { pointer: hook, onDragStart, setLocked } = setup();
    act(() => hook.current.onPointerDown('gh', pointer(0, 0, 'touch')));
    setLocked(true);
    act(wait);
    setLocked(false);
    act(() => hook.current.onPointerMove(pointer(40, 0, 'touch')));
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it('ignores a press while the plan is locked', () => {
    const { pointer: hook, onSelect, onDragStart, setLocked } = setup();
    setLocked(true);
    act(() => hook.current.onPointerDown('gh', pointer(0, 0)));
    setLocked(false);
    act(() => hook.current.onPointerMove(pointer(40, 0)));
    expect(onSelect).not.toHaveBeenCalled();
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it('ends the drag on release', () => {
    const { pointer: hook, onDragEnd } = setup();
    act(() => hook.current.onPointerDown('gh', pointer(0, 0)));
    act(() => hook.current.onPointerMove(pointer(20, 0)));
    act(() => hook.current.onPointerUp(pointer(20, 0)));
    expect(onDragEnd).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['middle', 1],
    ['secondary', 2]
  ])('ignores the %s mouse button', (_name, button) => {
    const { pointer: hook, onSelect, onDragStart } = setup();
    const down = pointer(10, 10, 'mouse', button);
    act(() => hook.current.onPointerDown('gh', down));
    act(() => hook.current.onPointerMove(pointer(40, 10, 'mouse', button)));
    expect(onSelect).not.toHaveBeenCalled();
    expect(onDragStart).not.toHaveBeenCalled();
    expect(down.stopPropagation).not.toHaveBeenCalled();
  });

  it('only selects on a click without movement', () => {
    const { pointer: hook, onSelect, onDragStart, onDragEnd } = setup();
    act(() => hook.current.onPointerDown('gh', pointer(5, 5)));
    act(() => hook.current.onPointerUp(pointer(5, 5)));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onDragEnd).not.toHaveBeenCalled();
  });

  it('ignores a touch move made before the long press', () => {
    const { pointer: hook, onDragStart } = setup();
    act(() => hook.current.onPointerDown('gh', pointer(0, 0, 'touch')));
    act(() => hook.current.onPointerMove(pointer(40, 0, 'touch')));
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it('drags a touch after holding for 300 ms', () => {
    const { pointer: hook, onDragStart, onDragMove } = setup();
    act(() => hook.current.onPointerDown('gh', pointer(0, 0, 'touch')));
    act(() => vi.advanceTimersByTime(300));
    act(() => hook.current.onPointerMove(pointer(40, 0, 'touch')));
    expect(onDragStart).toHaveBeenCalledWith('gh', 'touch');
    expect(onDragMove).toHaveBeenLastCalledWith(40, 0);
  });

  it('does not arm the touch drag one millisecond before 300 ms', () => {
    const { pointer: hook, onDragStart } = setup();
    act(() => hook.current.onPointerDown('gh', pointer(0, 0, 'touch')));
    act(() => vi.advanceTimersByTime(299));
    act(() => hook.current.onPointerMove(pointer(40, 0, 'touch')));
    expect(onDragStart).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    act(() => hook.current.onPointerMove(pointer(80, 0, 'touch')));
    expect(onDragStart).toHaveBeenCalledWith('gh', 'touch');
  });

  it('cancels the pending long press on release', () => {
    const { pointer: hook, onDragStart } = setup();
    act(() => hook.current.onPointerDown('gh', pointer(0, 0, 'touch')));
    expect(vi.getTimerCount()).toBe(1);
    act(() => hook.current.onPointerUp(pointer(0, 0, 'touch')));
    expect(vi.getTimerCount()).toBe(0);
    act(() => hook.current.onPointerMove(pointer(40, 0, 'touch')));
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it('ends an active drag when the pointer is cancelled', () => {
    const { pointer: hook, onDragEnd } = setup();
    act(() => hook.current.onPointerDown('gh', pointer(0, 0)));
    act(() => hook.current.onPointerMove(pointer(20, 0)));
    act(() => hook.current.onPointerCancel(pointer(20, 0)));
    expect(onDragEnd).toHaveBeenCalledTimes(1);
  });
});
