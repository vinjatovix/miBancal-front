import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import TransplantPlacementBar, {
  type TransplantPlacementBarProps
} from '../../../../src/components/beds/layout/TransplantPlacementBar';

function renderBar(overrides: Partial<TransplantPlacementBarProps> = {}) {
  const props: TransplantPlacementBarProps = {
    bedName: 'Bancal grande',
    pending: [],
    conflicts: [],
    onChangeDestination: vi.fn(),
    onCancel: vi.fn(),
    onConfirm: vi.fn(),
    ...overrides
  };
  render(<TransplantPlacementBar {...props} />);
  return props;
}

function confirmButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Confirmar trasplante' });
}

describe('TransplantPlacementBar', () => {
  it('announces the crops left to place', () => {
    renderBar({ pending: [{ id: 'c1', name: 'Lechuga' }] });

    expect(screen.getByText('Queda 1 por colocar')).toBeInTheDocument();
    expect(screen.getByText('Lechuga')).toBeInTheDocument();
  });

  it('announces several crops left to place', () => {
    renderBar({
      pending: [
        { id: 'c1', name: 'Lechuga' },
        { id: 'c2', name: 'Cebolla' }
      ]
    });

    expect(screen.getByText('Quedan 2 por colocar')).toBeInTheDocument();
  });

  it('announces that every crop is placed', () => {
    renderBar();

    expect(screen.getByText('Todos colocados')).toBeInTheDocument();
  });

  it('lists one conflict per crop', () => {
    renderBar({
      conflicts: [
        { id: 'c1', name: 'Lechuga', kind: 'collision' },
        { id: 'c2', name: 'Cebolla', kind: 'outOfBounds' }
      ]
    });

    expect(
      screen.getByText('Lechuga choca con otro cultivo')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Cebolla queda fuera del bancal')
    ).toBeInTheDocument();
  });

  it.each([
    [
      'a crop left to place',
      { pending: [{ id: 'c1', name: 'Lechuga' }] },
      'Coloca todos los cultivos antes de confirmar'
    ],
    [
      'a conflict',
      {
        conflicts: [{ id: 'c1', name: 'Lechuga', kind: 'collision' as const }]
      },
      'Corrige los cultivos con conflicto antes de confirmar'
    ]
  ])('blocks the confirmation with %s', async (_label, overrides, reason) => {
    const user = userEvent.setup();
    const props = renderBar(overrides);

    await user.click(confirmButton());

    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    expect(confirmButton()).toHaveAccessibleDescription(reason);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it('calls each handler', async () => {
    const user = userEvent.setup();
    const props = renderBar();

    await user.click(screen.getByRole('button', { name: 'Cambiar destino' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.click(confirmButton());

    expect(props.onChangeDestination).toHaveBeenCalledTimes(1);
    expect(props.onCancel).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('disables every action while submitting', () => {
    renderBar({ isSubmitting: true });

    expect(
      screen.getByRole('button', { name: 'Cambiar destino' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(confirmButton()).toBeDisabled();
  });

  it('shows the failure of the last attempt', () => {
    renderBar({ failureMessage: 'Un cultivo choca con otro cultivo.' });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Un cultivo choca con otro cultivo.'
    );
  });

  it('takes the focus on mount', () => {
    renderBar();

    expect(
      screen.getByRole('toolbar', {
        name: 'Colocar el trasplante en Bancal grande'
      })
    ).toHaveFocus();
  });
});
