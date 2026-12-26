import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import UnappliedDetailsDialog from '../../../../../src/pages/locations/LocationLayoutPage/components/UnappliedDetailsDialog';

const answers = { onApply: vi.fn(), onDiscard: vi.fn(), onClose: vi.fn() };

function renderDialog() {
  render(<UnappliedDetailsDialog isOpen {...answers} />);
  return userEvent.setup();
}

describe('UnappliedDetailsDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['Aplicar', 'onApply'],
    ['Descartar', 'onDiscard'],
    ['Cerrar ventana', 'onClose']
  ] as const)('answers with %s', async (name, expected) => {
    const user = renderDialog();

    await user.click(screen.getByRole('button', { name }));

    const called = Object.entries(answers)
      .filter(([, answer]) => answer.mock.calls.length > 0)
      .map(([answer]) => answer);
    expect(called).toEqual([expected]);
  });

  it('closes with Escape', async () => {
    const user = renderDialog();

    await user.keyboard('{Escape}');

    expect(answers.onClose).toHaveBeenCalledTimes(1);
  });

  it('names itself and keeps the focus inside', async () => {
    const user = renderDialog();
    const dialog = screen.getByRole('dialog', {
      name: '¿Aplicar los datos del cultivo?'
    });
    expect(dialog).toHaveTextContent(
      'Has cambiado datos que aún no están en el plano.'
    );

    for (let step = 0; step < 4; step++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });
});
