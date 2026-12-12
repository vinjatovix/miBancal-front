import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedDuplicationDialog, {
  type BedDuplicationDialogProps
} from '../../../../src/components/beds/layout/BedDuplicationDialog/BedDuplicationDialog';

function buildProps(
  overrides: Partial<BedDuplicationDialogProps> = {}
): BedDuplicationDialogProps {
  return {
    phase: 'form',
    isLoading: false,
    bedName: 'Maceta',
    hasLiveCrops: true,
    progress: null,
    result: null,
    onConfirm: vi.fn(),
    onClose: vi.fn(),
    ...overrides
  };
}

describe('BedDuplicationDialog', () => {
  it('renders nothing while idle', () => {
    render(<BedDuplicationDialog {...buildProps({ phase: 'idle' })} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows a titled dialog with one copy by default', () => {
    render(<BedDuplicationDialog {...buildProps()} />);

    expect(
      screen.getByRole('dialog', { name: 'Duplicar «Maceta»' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Número de copias')).toHaveValue('1');
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeEnabled();
  });

  it.each(['0', '21', '1.5', '1,5', '', 'abc'])(
    'disables confirming and explains the reason for %j copies',
    async (value) => {
      const user = userEvent.setup();
      render(<BedDuplicationDialog {...buildProps()} />);
      const field = screen.getByLabelText('Número de copias');

      await user.clear(field);
      if (value) await user.type(field, value);

      expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Indica un número entero entre 1 y 20.'
      );
      expect(field).toHaveAccessibleDescription(
        'Indica un número entero entre 1 y 20.'
      );
    }
  );

  it.each(['1', '20'])('accepts %s copies', async (value) => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<BedDuplicationDialog {...props} />);
    const field = screen.getByLabelText('Número de copias');

    await user.clear(field);
    await user.type(field, value);
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(props.onConfirm).toHaveBeenCalledWith({
      copies: Number(value),
      copyCrops: true
    });
  });

  it('checks the crops option by default when there are living crops', () => {
    render(<BedDuplicationDialog {...buildProps()} />);

    expect(
      screen.getByRole('checkbox', { name: 'Copiar también sus cultivos' })
    ).toBeChecked();
  });

  it('disables the crops option and says why without living crops', () => {
    render(<BedDuplicationDialog {...buildProps({ hasLiveCrops: false })} />);

    const checkbox = screen.getByRole('checkbox', {
      name: 'Copiar también sus cultivos'
    });
    expect(checkbox).toBeDisabled();
    expect(checkbox).not.toBeChecked();
    expect(
      screen.getByText('Este bancal no tiene cultivos vivos que copiar.')
    ).toBeInTheDocument();
  });

  it('sends copyCrops false when the option is unchecked', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<BedDuplicationDialog {...props} />);

    await user.click(
      screen.getByRole('checkbox', { name: 'Copiar también sus cultivos' })
    );
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(props.onConfirm).toHaveBeenCalledWith({
      copies: 1,
      copyCrops: false
    });
  });

  it('keeps confirming disabled while the source is loading', () => {
    render(<BedDuplicationDialog {...buildProps({ isLoading: true })} />);

    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
    expect(screen.getByText('Preparando la duplicación...')).toBeVisible();
  });

  it('closes from the cancel button', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<BedDuplicationDialog {...props} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('cannot be closed and announces the progress while running', async () => {
    const user = userEvent.setup();
    const props = buildProps({
      phase: 'running',
      progress: { current: 3, total: 10 }
    });
    render(<BedDuplicationDialog {...props} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Creando copia 3 de 10…'
    );
    expect(screen.getByRole('button', { name: /Cerrar/ })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('shows the summary once the run ends partially', () => {
    render(
      <BedDuplicationDialog
        {...buildProps({
          phase: 'summary',
          result: {
            requested: 10,
            created: [],
            failedAt: 0,
            layoutError: null,
            cropsRequested: false
          }
        })}
      />
    );

    expect(
      screen.getByRole('dialog', { name: 'Duplicación incompleta' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Se han creado 0 de 10 copias.')
    ).toBeInTheDocument();
  });
});
