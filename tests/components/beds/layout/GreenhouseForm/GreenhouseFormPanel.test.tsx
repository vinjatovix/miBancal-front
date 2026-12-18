import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import GreenhouseFormPanel, {
  type GreenhouseFormPanelProps
} from '../../../../../src/components/beds/layout/GreenhouseForm/GreenhouseFormPanel';

const REQUEST_ID = '66666666-6666-4666-8666-666666666669';
const HELP =
  'Una estructura que protege tus bancales. Los bancales que queden dentro pasan a entorno «Invernadero».';

function buildProps(
  overrides: Partial<GreenhouseFormPanelProps> = {}
): GreenhouseFormPanelProps {
  return {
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
  await user.click(screen.getByRole('button', { name: 'Crear' }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GreenhouseFormPanel', () => {
  describe('create mode', () => {
    it('shows the title, the help and empty fields with examples', () => {
      render(<GreenhouseFormPanel {...buildProps()} />);

      const dialog = screen.getByRole('dialog', { name: 'Nuevo invernadero' });
      expect(dialog).toHaveAccessibleDescription(HELP);
      const name = screen.getByLabelText('Nombre');
      const width = screen.getByLabelText('Ancho (cm)');
      const height = screen.getByLabelText('Largo (cm)');
      expect(name).toHaveAttribute('type', 'text');
      expect(name).toHaveValue('');
      expect(name).toHaveAttribute('placeholder', 'Invernadero norte');
      expect(width).toHaveAttribute('type', 'number');
      expect(width).toHaveValue(null);
      expect(width).toHaveAttribute('placeholder', '600');
      expect(height).toHaveValue(null);
      expect(height).toHaveAttribute('placeholder', '300');
      expect(screen.getByRole('button', { name: 'Crear' })).toBeEnabled();
    });

    it('focuses the name field when it opens', () => {
      render(<GreenhouseFormPanel {...buildProps()} />);

      expect(screen.getByLabelText('Nombre')).toHaveFocus();
    });

    it('shows the name error next to the field and does not submit', async () => {
      const onSubmit = vi.fn();
      render(<GreenhouseFormPanel {...buildProps({ onSubmit })} />);

      await fill('   ', '600', '300');

      expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription(
        'Escribe un nombre.'
      );
      expect(onSubmit).toHaveBeenCalledTimes(0);
    });

    it('marks the invalid width and does not submit', async () => {
      const onSubmit = vi.fn();
      render(<GreenhouseFormPanel {...buildProps({ onSubmit })} />);

      await fill('Norte', '0', '300');

      const width = screen.getByLabelText('Ancho (cm)');
      expect(width).toHaveAttribute('aria-invalid', 'true');
      expect(width).toHaveAccessibleDescription(
        'Escribe un ancho mayor que 0.'
      );
      expect(screen.getByLabelText('Nombre')).not.toHaveAttribute(
        'aria-invalid'
      );
      expect(onSubmit).toHaveBeenCalledTimes(0);
    });

    it('submits the normalised values with a generated id', async () => {
      const onSubmit = vi.fn();
      render(<GreenhouseFormPanel {...buildProps({ onSubmit })} />);

      await fill('  Norte  ', '600', '300');

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith(
        { name: 'Norte', width: 600, height: 300 },
        expect.stringMatching(/^[0-9a-f-]{36}$/)
      );
    });

    it('reuses the same id when retrying after a failure', async () => {
      vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce(REQUEST_ID);
      const onSubmit = vi.fn();
      const { rerender } = render(
        <GreenhouseFormPanel {...buildProps({ onSubmit })} />
      );
      await fill('Norte', '600', '300');

      rerender(
        <GreenhouseFormPanel
          {...buildProps({ onSubmit, error: 'No hay conexión.' })}
        />
      );
      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Crear' }));

      const values = { name: 'Norte', width: 600, height: 300 };
      expect(onSubmit).toHaveBeenCalledTimes(2);
      expect(onSubmit).toHaveBeenNthCalledWith(1, values, REQUEST_ID);
      expect(onSubmit).toHaveBeenNthCalledWith(2, values, REQUEST_ID);
    });

    it('shows the server error in an alert region', () => {
      render(
        <GreenhouseFormPanel
          {...buildProps({
            error: 'El invernadero se solaparía con el invernadero «Sur».'
          })}
        />
      );

      expect(screen.getByRole('alert')).toHaveTextContent(
        'El invernadero se solaparía con el invernadero «Sur».'
      );
    });

    it('hides the previous server error when the form fails to validate', async () => {
      render(
        <GreenhouseFormPanel {...buildProps({ error: 'No hay conexión.' })} />
      );
      expect(screen.getByRole('alert')).toHaveTextContent('No hay conexión.');

      await fill('', '600', '300');

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByText('No hay conexión.')).not.toBeInTheDocument();
    });

    it('marks the server-rejected field with its error', () => {
      render(
        <GreenhouseFormPanel {...buildProps({ invalidFields: ['height'] })} />
      );

      expect(screen.getByLabelText('Largo (cm)')).toHaveAccessibleDescription(
        'Escribe un largo mayor que 0.'
      );
    });

    it('disables both actions while the request runs', () => {
      render(<GreenhouseFormPanel {...buildProps({ submitting: true })} />);

      expect(screen.getByRole('button', { name: 'Crear' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    });

    it.each(['Cancelar', 'Cerrar panel de creación'])(
      'closes the panel with «%s»',
      async (label) => {
        const onClose = vi.fn();
        render(<GreenhouseFormPanel {...buildProps({ onClose })} />);

        await userEvent
          .setup()
          .click(screen.getByRole('button', { name: label }));

        expect(onClose).toHaveBeenCalledTimes(1);
      }
    );
  });

  describe('edit mode', () => {
    it('shows the edit title, the save action and the current values', () => {
      render(
        <GreenhouseFormPanel
          {...buildProps({
            mode: 'edit',
            initial: { name: 'Sur', width: 450, height: 200 }
          })}
        />
      );

      expect(
        screen.getByRole('dialog', { name: 'Editar invernadero' })
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled();
      expect(
        screen.queryByRole('button', { name: 'Crear' })
      ).not.toBeInTheDocument();
      expect(screen.getByLabelText('Nombre')).toHaveValue('Sur');
      expect(screen.getByLabelText('Ancho (cm)')).toHaveValue(450);
      expect(screen.getByLabelText('Largo (cm)')).toHaveValue(200);
    });

    it('blocks a size that breaks a layout rule', async () => {
      const message = 'El bancal «Tomates» cruzaría la pared del invernadero.';
      const onSubmit = vi.fn();
      const validateRules = vi.fn(() => message);
      render(
        <GreenhouseFormPanel
          {...buildProps({
            mode: 'edit',
            initial: { name: 'Norte', width: 600, height: 300 },
            validateRules,
            onSubmit
          })}
        />
      );
      const user = userEvent.setup();

      await user.clear(screen.getByLabelText('Ancho (cm)'));
      await user.type(screen.getByLabelText('Ancho (cm)'), '450');
      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      expect(validateRules).toHaveBeenCalledExactlyOnceWith({
        width: 450,
        height: 300
      });
      expect(screen.getByRole('alert')).toHaveTextContent(message);
      expect(onSubmit).toHaveBeenCalledTimes(0);
    });

    it('hides the rule error as soon as a field changes', async () => {
      render(
        <GreenhouseFormPanel
          {...buildProps({
            mode: 'edit',
            initial: { name: 'Norte', width: 600, height: 300 },
            validateRules: () =>
              'El bancal «Tomates» cruzaría la pared del invernadero.'
          })}
        />
      );
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Guardar' }));
      expect(screen.getByRole('alert')).toBeInTheDocument();

      await user.type(screen.getByLabelText('Ancho (cm)'), '0');

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('submits when the new size keeps every layout rule', async () => {
      const onSubmit = vi.fn();
      render(
        <GreenhouseFormPanel
          {...buildProps({
            mode: 'edit',
            initial: { name: 'Norte', width: 600, height: 300 },
            validateRules: () => null,
            onSubmit
          })}
        />
      );

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Guardar' }));

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
        { name: 'Norte', width: 600, height: 300 },
        expect.any(String)
      );
    });
  });
});
