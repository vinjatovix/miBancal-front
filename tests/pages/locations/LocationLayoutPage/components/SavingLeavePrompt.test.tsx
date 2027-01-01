import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SavingLeavePrompt from '../../../../../src/pages/locations/LocationLayoutPage/components/SavingLeavePrompt';

function openPrompt() {
  const proceed = vi.fn();
  const reset = vi.fn();
  const view = render(
    <SavingLeavePrompt isSaving proceed={proceed} reset={reset} />
  );
  const leaveButton = screen.getByRole('button', { name: 'Salir ahora' });
  return {
    proceed,
    reset,
    leaveNow: () => fireEvent.click(leaveButton),
    wait: () =>
      fireEvent.click(screen.getByRole('button', { name: 'Esperar' })),
    endSave: () =>
      view.rerender(
        <SavingLeavePrompt isSaving={false} proceed={proceed} reset={reset} />
      )
  };
}

describe('SavingLeavePrompt', () => {
  it('leaves once when the save ends while the next page is loading', () => {
    const { proceed, leaveNow, endSave } = openPrompt();

    leaveNow();
    endSave();

    expect(proceed).toHaveBeenCalledOnce();
  });

  it('leaves once when the button is pressed twice', () => {
    const { proceed, leaveNow } = openPrompt();

    leaveNow();
    leaveNow();

    expect(proceed).toHaveBeenCalledOnce();
  });

  it('stays in the plan when the save ends just after choosing to wait', () => {
    const { proceed, reset, wait, endSave } = openPrompt();

    wait();
    endSave();

    expect(reset).toHaveBeenCalledOnce();
    expect(proceed).not.toHaveBeenCalled();
  });

  it('does not stay in the plan after choosing to leave', () => {
    const { reset, leaveNow, wait } = openPrompt();

    leaveNow();
    wait();

    expect(reset).not.toHaveBeenCalled();
  });
});
