import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PendingLeavePrompt from '../../../../../src/pages/locations/LocationLayoutPage/components/PendingLeavePrompt';

function openPrompt() {
  const handlers = { onDiscard: vi.fn(), proceed: vi.fn(), reset: vi.fn() };
  const promptWith = (isNothingLeft: boolean) => (
    <PendingLeavePrompt
      prompt="Hay cambios"
      isNothingLeft={isNothingLeft}
      {...handlers}
    />
  );
  const view = render(promptWith(false));
  const press = (name: RegExp) =>
    fireEvent.click(screen.getByRole('button', { name }));
  return { ...handlers, press, empty: () => view.rerender(promptWith(true)) };
}

describe('PendingLeavePrompt', () => {
  it('leaves without an answer when nothing is left to lose', () => {
    const { proceed, onDiscard, empty } = openPrompt();

    empty();

    expect(proceed).toHaveBeenCalledOnce();
    expect(onDiscard).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('leaves once when discarding empties the changes', () => {
    const { proceed, onDiscard, press, empty } = openPrompt();

    press(/^Descartar/);
    empty();

    expect(onDiscard).toHaveBeenCalledOnce();
    expect(proceed).toHaveBeenCalledOnce();
  });

  it('stays when the changes are emptied after choosing to go on', () => {
    const { proceed, reset, press, empty } = openPrompt();

    press(/^Continuar editando/);
    empty();

    expect(reset).toHaveBeenCalledOnce();
    expect(proceed).not.toHaveBeenCalled();
  });
});
