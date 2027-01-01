import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import LockableButton from '../../../src/shared/components/LockableButton/LockableButton';
import { ControlLockContext } from '../../../src/shared/hooks/controlLock';

interface ControlCase {
  readonly isLocked: boolean;
  readonly disabled?: boolean;
}

function renderControl(initial: ControlCase) {
  const onClick = vi.fn();
  const onKeyDown = vi.fn();
  const ui = ({ isLocked, disabled = false }: ControlCase) => (
    <ControlLockContext value={isLocked}>
      <LockableButton
        disabled={disabled}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        Guardar
      </LockableButton>
    </ControlLockContext>
  );
  const { rerender } = render(ui(initial));
  return {
    onClick,
    onKeyDown,
    button: screen.getByRole('button', { name: 'Guardar' }),
    update: (next: ControlCase) => rerender(ui(next))
  };
}

describe('useLockedControl', () => {
  it.each([false, true])(
    'ignores presses and keeps the focus while locked (without action: %s)',
    async (disabled) => {
      const { button, update, onClick, onKeyDown } = renderControl({
        isLocked: false
      });
      await userEvent.tab();

      update({ isLocked: true, disabled });
      await userEvent.click(button);
      fireEvent.keyDown(button, { key: 'ArrowRight' });

      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toBeEnabled();
      expect(button).toHaveFocus();
      expect(onClick).not.toHaveBeenCalled();
      expect(onKeyDown).not.toHaveBeenCalled();
    }
  );

  it('keeps the focus after the lock until it leaves a control without action', async () => {
    const { button, update, onClick } = renderControl({ isLocked: false });
    await userEvent.tab();
    update({ isLocked: true });

    update({ isLocked: false, disabled: true });
    await userEvent.click(button);

    expect(button).toHaveFocus();
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(onClick).not.toHaveBeenCalled();

    await userEvent.tab();

    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute('aria-disabled');
  });

  it('keeps the focus when the action goes away after the lock', async () => {
    const { button, update } = renderControl({ isLocked: false });
    await userEvent.tab();
    update({ isLocked: true });
    update({ isLocked: false });

    update({ isLocked: false, disabled: true });

    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it('is disabled after the lock when it has neither action nor focus', () => {
    const { button, update } = renderControl({ isLocked: true });

    update({ isLocked: false, disabled: true });

    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute('aria-disabled');
  });

  it('works again after the lock', async () => {
    const { button, update, onClick } = renderControl({ isLocked: true });

    update({ isLocked: false });
    await userEvent.click(button);

    expect(button).not.toHaveAttribute('aria-disabled');
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is disabled as any other button when it was never locked', () => {
    const { button } = renderControl({ isLocked: false, disabled: true });

    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute('aria-disabled');
  });
});
