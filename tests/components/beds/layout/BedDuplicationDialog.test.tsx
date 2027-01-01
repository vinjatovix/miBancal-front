import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedDuplicationDialog, {
  type BedDuplicationDialogProps
} from '../../../../src/components/beds/layout/BedDuplicationDialog/BedDuplicationDialog';

const SOWN_TODAY = 'También los he sembrado hoy';

function buildProps(
  overrides: Partial<BedDuplicationDialogProps> = {}
): BedDuplicationDialogProps {
  return {
    phase: 'form',
    bedName: 'Maceta',
    hasLiveCrops: true,
    errorMessage: null,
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

  it('keeps the buttons outside the content that scrolls', () => {
    render(<BedDuplicationDialog {...buildProps()} />);

    const footer = screen
      .getByRole('dialog')
      .querySelector<HTMLElement>('.modal-footer');

    expect(footer).toContainElement(
      screen.getByRole('button', { name: 'Cancelar' })
    );
    expect(footer).toContainElement(
      screen.getByRole('button', { name: 'Confirmar' })
    );
  });

  it('starts again with one copy after closing', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    const { rerender } = render(<BedDuplicationDialog {...props} />);
    const field = screen.getByLabelText('Número de copias');
    await user.clear(field);
    await user.type(field, '7');

    rerender(<BedDuplicationDialog {...props} phase="idle" />);
    rerender(<BedDuplicationDialog {...props} />);

    expect(screen.getByLabelText('Número de copias')).toHaveValue('1');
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

  it('offers an empty box to confirm the sowings and explains it', () => {
    render(<BedDuplicationDialog {...buildProps()} />);
    const sownToday = screen.getByRole('checkbox', { name: SOWN_TODAY });

    expect(sownToday).not.toBeChecked();
    expect(sownToday).toHaveAccessibleDescription(
      /solo .*«Semilla, sembrada en el huerto»/i
    );
  });

  it('confirms the sowings of the copies when the box is checked', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<BedDuplicationDialog {...props} />);

    await user.click(screen.getByRole('checkbox', { name: SOWN_TODAY }));
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({
      copies: 1,
      copyCrops: true,
      sownToday: true
    });
  });

  it('forgets the sowings when the crops are not copied', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<BedDuplicationDialog {...props} />);
    const copyCrops = screen.getByRole('checkbox', {
      name: 'Copiar también sus cultivos'
    });
    await user.click(screen.getByRole('checkbox', { name: SOWN_TODAY }));

    await user.click(copyCrops);
    expect(
      screen.queryByRole('checkbox', { name: SOWN_TODAY })
    ).not.toBeInTheDocument();
    await user.click(copyCrops);

    expect(
      screen.getByRole('checkbox', { name: SOWN_TODAY })
    ).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({
      copies: 1,
      copyCrops: true
    });
  });

  it('does not ask about sowings without living crops', () => {
    render(<BedDuplicationDialog {...buildProps({ hasLiveCrops: false })} />);

    expect(
      screen.queryByRole('checkbox', { name: SOWN_TODAY })
    ).not.toBeInTheDocument();
  });

  it('closes from the cancel button', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<BedDuplicationDialog {...props} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('shows no error while the form is fine', () => {
    render(<BedDuplicationDialog {...buildProps()} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error of a failed attempt and lets the user confirm again', async () => {
    const user = userEvent.setup();
    const props = buildProps({ errorMessage: 'No se han podido crear.' });
    render(<BedDuplicationDialog {...props} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se han podido crear.'
    );
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(props.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('keeps the typed values, disables the form and cannot be closed while running', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    const { rerender } = render(<BedDuplicationDialog {...props} />);
    const field = screen.getByLabelText('Número de copias');
    await user.clear(field);
    await user.type(field, '7');
    await user.click(
      screen.getByRole('checkbox', { name: 'Copiar también sus cultivos' })
    );

    rerender(<BedDuplicationDialog {...props} phase="running" />);

    expect(screen.getByLabelText('Número de copias')).toHaveValue('7');
    expect(screen.getByLabelText('Número de copias')).toBeDisabled();
    const checkbox = screen.getByRole('checkbox', {
      name: 'Copiar también sus cultivos'
    });
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Creando las copias…');
    await user.keyboard('{Escape}');
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('keeps the typed values when a failed attempt returns to the form', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    const { rerender } = render(<BedDuplicationDialog {...props} />);
    const field = screen.getByLabelText('Número de copias');
    await user.clear(field);
    await user.type(field, '4');

    rerender(<BedDuplicationDialog {...props} phase="running" />);
    rerender(
      <BedDuplicationDialog {...props} errorMessage="No se han podido crear." />
    );

    expect(screen.getByLabelText('Número de copias')).toHaveValue('4');
    expect(screen.getByLabelText('Número de copias')).toBeEnabled();
  });
});
