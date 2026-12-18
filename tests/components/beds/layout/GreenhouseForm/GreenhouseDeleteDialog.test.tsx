import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import GreenhouseDeleteDialog, {
  type GreenhouseDeleteDialogProps
} from '../../../../../src/components/beds/layout/GreenhouseForm/GreenhouseDeleteDialog';

function buildProps(
  overrides: Partial<GreenhouseDeleteDialogProps> = {}
): GreenhouseDeleteDialogProps {
  return {
    isOpen: true,
    name: 'Norte',
    bedCount: 0,
    isDeleting: false,
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    ...overrides
  };
}

describe('GreenhouseDeleteDialog', () => {
  it('asks to confirm the deletion of an empty greenhouse', () => {
    render(<GreenhouseDeleteDialog {...buildProps()} />);

    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('¿Borrar el invernadero «Norte»?');
    expect(dialog).not.toHaveTextContent('se quedan donde están');
  });

  it('tells that the beds inside stay where they are', () => {
    render(<GreenhouseDeleteDialog {...buildProps({ bedCount: 2 })} />);

    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      '¿Borrar el invernadero «Norte»? Sus 2 bancales se quedan donde están, con entorno «Invernadero».'
    );
  });

  it('uses the singular for a single bed inside', () => {
    render(<GreenhouseDeleteDialog {...buildProps({ bedCount: 1 })} />);

    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'Su bancal se queda donde está, con entorno «Invernadero».'
    );
  });

  it('confirms once with «Borrar»', async () => {
    const onConfirm = vi.fn();
    render(<GreenhouseDeleteDialog {...buildProps({ onConfirm })} />);

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Borrar' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('cancels with «Cancelar»', async () => {
    const onCancel = vi.fn();
    render(<GreenhouseDeleteDialog {...buildProps({ onCancel })} />);

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('blocks both actions while the deletion runs', () => {
    render(<GreenhouseDeleteDialog {...buildProps({ isDeleting: true })} />);

    expect(screen.getByRole('button', { name: 'Borrando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  });

  it('renders nothing while closed', () => {
    render(<GreenhouseDeleteDialog {...buildProps({ isOpen: false })} />);

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
