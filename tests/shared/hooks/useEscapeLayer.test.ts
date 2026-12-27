import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEscapeLayer } from '../../../src/shared/hooks/useEscapeLayer';

const onWindowKeyDown = vi.fn();

interface LayerProps {
  readonly isOpen: boolean;
  readonly onEscape: () => boolean;
}

function openLayer(onEscape: () => boolean, isOpen = true) {
  return renderHook(
    (props: LayerProps) => useEscapeLayer(props.isOpen, props.onEscape),
    { initialProps: { isOpen, onEscape } }
  );
}

function press(key = 'Escape', repeat = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    repeat,
    bubbles: true,
    cancelable: true
  });
  document.body.dispatchEvent(event);
  return event;
}

const consumes = () => vi.fn(() => true);
const yields = () => vi.fn(() => false);

describe('useEscapeLayer', () => {
  beforeEach(() => {
    onWindowKeyDown.mockClear();
    window.addEventListener('keydown', onWindowKeyDown);
  });

  afterEach(() => {
    window.removeEventListener('keydown', onWindowKeyDown);
  });

  it('closes only the last opened layer', () => {
    const [first, second] = [consumes(), consumes()];
    openLayer(first);
    const { unmount } = openLayer(second);

    press();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();

    unmount();
    press();
    expect(first).toHaveBeenCalledOnce();
  });

  it('keeps the order when a lower layer renders again', () => {
    const [first, second] = [consumes(), consumes()];
    const { rerender } = openLayer(yields());
    openLayer(second);

    rerender({ isOpen: true, onEscape: first });
    press();

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it('hides the consumed key press from the other listeners', () => {
    openLayer(consumes());
    const onCapture = vi.fn();
    window.addEventListener('keydown', onCapture, { capture: true });

    const event = press();
    window.removeEventListener('keydown', onCapture, { capture: true });

    expect(event.defaultPrevented).toBe(true);
    expect(onCapture).not.toHaveBeenCalled();
    expect(onWindowKeyDown).not.toHaveBeenCalled();
  });

  it('closes nothing while Escape is held down', () => {
    const onEscape = consumes();
    openLayer(onEscape);

    press('Escape', true);
    expect(onEscape).not.toHaveBeenCalled();

    press();
    expect(onEscape).toHaveBeenCalledOnce();
  });

  it('consumes nothing while closed', () => {
    const onEscape = consumes();
    openLayer(onEscape, false);

    press();

    expect(onEscape).not.toHaveBeenCalled();
    expect(onWindowKeyDown).toHaveBeenCalledOnce();
  });

  it('lets any other key through', () => {
    const onEscape = consumes();
    openLayer(onEscape);

    press('Tab');

    expect(onEscape).not.toHaveBeenCalled();
    expect(onWindowKeyDown).toHaveBeenCalledOnce();
  });

  it('lets the key press through when every layer yields it', () => {
    const [first, second] = [yields(), yields()];
    openLayer(first);
    openLayer(second);

    expect(press().defaultPrevented).toBe(false);

    expect(second).toHaveBeenCalledOnce();
    expect(first).toHaveBeenCalledOnce();
    expect(onWindowKeyDown).toHaveBeenCalledOnce();
  });

  it('offers a yielded key press to the layer below', () => {
    const below = consumes();
    openLayer(below);
    openLayer(yields());

    press();

    expect(below).toHaveBeenCalledOnce();
    expect(onWindowKeyDown).not.toHaveBeenCalled();
  });
});
