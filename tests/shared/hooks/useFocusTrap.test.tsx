import { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFocusTrap } from '../../../src/shared/hooks/useFocusTrap';

function TrapContainer({ isOpen }: { readonly isOpen: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, ref);

  return (
    <div ref={ref}>
      <button type="button">First</button>
      <input type="text" placeholder="Middle" />
      <button type="button">Last</button>
    </div>
  );
}

function ChangingTrap({
  lastIsDisabled
}: {
  readonly lastIsDisabled: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(true, ref);

  return (
    <div ref={ref}>
      <button type="button">First</button>
      <input type="text" />
      <button type="button" disabled={lastIsDisabled}>
        Last
      </button>
    </div>
  );
}

describe('useFocusTrap', () => {
  it('focuses the first focusable element when opened', () => {
    render(<TrapContainer isOpen={true} />);

    const firstButton = screen.getByRole('button', { name: 'First' });

    expect(document.activeElement).toBe(firstButton);
  });

  it('cycles focus from last element to first element on Tab', () => {
    render(<TrapContainer isOpen={true} />);
    const firstButton = screen.getByRole('button', { name: 'First' });
    const lastButton = screen.getByRole('button', { name: 'Last' });
    lastButton.focus();

    fireEvent.keyDown(lastButton, { key: 'Tab', shiftKey: false });

    expect(document.activeElement).toBe(firstButton);
  });

  it('cycles focus from first element to last element on Shift+Tab', () => {
    render(<TrapContainer isOpen={true} />);
    const firstButton = screen.getByRole('button', { name: 'First' });
    const lastButton = screen.getByRole('button', { name: 'Last' });
    firstButton.focus();

    fireEvent.keyDown(firstButton, { key: 'Tab', shiftKey: true });

    expect(document.activeElement).toBe(lastButton);
  });

  it('does not focus first element when isOpen is false', () => {
    render(<TrapContainer isOpen={false} />);

    const firstButton = screen.getByRole('button', { name: 'First' });

    expect(document.activeElement).not.toBe(firstButton);
  });

  it('cycles from the last enabled element when the last button is disabled', () => {
    render(<ChangingTrap lastIsDisabled={true} />);
    const first = screen.getByRole('button', { name: 'First' });
    const middle = screen.getByRole('textbox');
    middle.focus();

    fireEvent.keyDown(middle, { key: 'Tab' });

    expect(first).toHaveFocus();
  });

  it('includes the elements that become available after opening', () => {
    const { rerender } = render(<ChangingTrap lastIsDisabled={true} />);
    rerender(<ChangingTrap lastIsDisabled={false} />);
    const first = screen.getByRole('button', { name: 'First' });
    first.focus();

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });

    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
  });
});
