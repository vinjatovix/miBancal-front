import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import TransplantPendingDialog, {
  type TransplantPendingDialogProps
} from '../../../../src/components/beds/layout/TransplantDialog/TransplantPendingDialog';

function renderDialog(overrides: Partial<TransplantPendingDialogProps> = {}) {
  const props: TransplantPendingDialogProps = {
    placed: 14,
    pending: 6,
    origin: 'lechugas',
    onLeave: vi.fn(),
    onBring: vi.fn(),
    onKeepPlacing: vi.fn(),
    ...overrides
  };
  render(<TransplantPendingDialog {...props} />);
  return props;
}

function button(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

describe('TransplantPendingDialog', () => {
  it('asks about the crops left with the source bed in the main answer', () => {
    renderDialog();

    expect(
      screen.getByRole('dialog', { name: 'Has colocado 14 de 20 plantas' })
    ).toHaveAccessibleDescription('¿Qué hacemos con las 6 que faltan?');
    expect(button('Dejarlas en «lechugas»')).toHaveClass('app-button--primary');
  });

  it('asks about a single crop left', () => {
    renderDialog({ placed: 2, pending: 1 });

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      '¿Qué hacemos con la que falta?'
    );
    expect(button('Dejarla en «lechugas»')).toBeInTheDocument();
    expect(button('Llevarla sin colocar')).toBeInTheDocument();
  });

  it.each([
    [6, 'Dejarlas donde estaban'],
    [1, 'Dejarla donde estaba']
  ])(
    'names no bed for %i crops without a known source bed',
    (pending, name) => {
      renderDialog({ pending, origin: null });

      expect(button(name)).toBeInTheDocument();
    }
  );

  it.each([
    ['Dejarlas en «lechugas»', 'onLeave'],
    ['Llevarlas sin colocar', 'onBring'],
    ['Seguir colocando', 'onKeepPlacing']
  ] as const)('answers once with %s', async (name, handler) => {
    const props = renderDialog();

    await userEvent.setup().click(button(name));

    const handlers = [props.onLeave, props.onBring, props.onKeepPlacing];
    expect(props[handler]).toHaveBeenCalledTimes(1);
    expect(handlers.flatMap((spy) => vi.mocked(spy).mock.calls)).toHaveLength(
      1
    );
  });
});
