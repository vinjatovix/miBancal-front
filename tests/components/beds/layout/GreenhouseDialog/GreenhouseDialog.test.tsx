import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import GreenhouseDialog, {
  type GreenhouseDialogProps
} from '../../../../../src/components/beds/layout/GreenhouseDialog/GreenhouseDialog';

function buildProps(
  overrides: Partial<GreenhouseDialogProps> = {}
): GreenhouseDialogProps {
  return {
    isOpen: true,
    mode: 'create',
    onSubmit: vi.fn(),
    onClose: vi.fn(),
    error: null,
    submitting: false,
    ...overrides
  };
}

async function fill(name: string, width: string, height: string) {
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText('Nombre'));
  if (name) await user.type(screen.getByLabelText('Nombre'), name);
  await user.clear(screen.getByLabelText('Ancho (cm)'));
  if (width) await user.type(screen.getByLabelText('Ancho (cm)'), width);
  await user.clear(screen.getByLabelText('Largo (cm)'));
  if (height) await user.type(screen.getByLabelText('Largo (cm)'), height);
  await user.click(screen.getByRole('button', { name: 'Añadir' }));
}

describe('GreenhouseDialog', () => {
  it('asks for name, width and length when creating', () => {
    render(<GreenhouseDialog {...buildProps()} />);

    expect(
      screen.getByRole('dialog', { name: 'Añadir invernadero' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Ancho (cm)')).toHaveAttribute(
      'type',
      'number'
    );
    expect(screen.getByLabelText('Largo (cm)')).toHaveAttribute(
      'type',
      'number'
    );
  });

  it('shows the name error next to the field and does not submit', async () => {
    const onSubmit = vi.fn();
    render(<GreenhouseDialog {...buildProps({ onSubmit })} />);

    await fill('   ', '600', '300');

    expect(screen.getByText('Escribe un nombre.')).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(0);
  });

  it('marks the invalid field and describes it with its error', async () => {
    render(<GreenhouseDialog {...buildProps()} />);

    await fill('Norte', '0', '300');

    const width = screen.getByLabelText('Ancho (cm)');
    expect(width).toHaveAttribute('aria-invalid', 'true');
    expect(width).toHaveAccessibleDescription('Escribe un ancho mayor que 0.');
    expect(screen.getByLabelText('Nombre')).not.toHaveAttribute('aria-invalid');
  });

  it('hides the previous server error when the form fails to validate', async () => {
    render(<GreenhouseDialog {...buildProps({ error: 'No hay conexión.' })} />);

    await fill('', '600', '300');

    expect(screen.getByText('Escribe un nombre.')).toBeInTheDocument();
    expect(screen.queryByText('No hay conexión.')).not.toBeInTheDocument();
  });

  it('shows the width error and does not submit with a zero width', async () => {
    const onSubmit = vi.fn();
    render(<GreenhouseDialog {...buildProps({ onSubmit })} />);

    await fill('Norte', '0', '300');

    expect(
      screen.getByText('Escribe un ancho mayor que 0.')
    ).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(0);
  });

  it('submits the normalised values with a generated id', async () => {
    const onSubmit = vi.fn();
    render(<GreenhouseDialog {...buildProps({ onSubmit })} />);

    await fill('  Norte  ', '600', '300');

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      { name: 'Norte', width: 600, height: 300 },
      expect.stringMatching(/^[0-9a-f-]{36}$/)
    );
  });

  it('shows a rule error in an alert region', () => {
    render(
      <GreenhouseDialog
        {...buildProps({
          error: 'El invernadero se solaparía con el invernadero «Sur».'
        })}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'El invernadero se solaparía con el invernadero «Sur».'
    );
  });

  it('reuses the same id when retrying after a network failure', async () => {
    const onSubmit = vi.fn();
    const { rerender } = render(
      <GreenhouseDialog {...buildProps({ onSubmit })} />
    );
    await fill('Norte', '600', '300');

    rerender(
      <GreenhouseDialog
        {...buildProps({ onSubmit, error: 'No hay conexión.' })}
      />
    );
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Añadir' }));

    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onSubmit.mock.calls[1]?.[1]).toBe(onSubmit.mock.calls[0]?.[1]);
  });

  it('marks the server-rejected field with its error', () => {
    render(<GreenhouseDialog {...buildProps({ invalidFields: ['height'] })} />);

    expect(
      screen.getByText('Escribe un largo mayor que 0.')
    ).toBeInTheDocument();
  });

  it('disables submitting while the request runs', () => {
    render(<GreenhouseDialog {...buildProps({ submitting: true })} />);

    expect(screen.getByRole('button', { name: 'Añadir' })).toBeDisabled();
  });
});
