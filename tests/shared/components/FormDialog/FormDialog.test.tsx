import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import FormDialog from '../../../../src/shared/components/FormDialog/FormDialog';
import TextField from '../../../../src/shared/components/TextField/TextField';

function buildDialog(props: Partial<ComponentProps<typeof FormDialog>> = {}) {
  return (
    <FormDialog
      title="Anotar labor"
      submitText="Guardar"
      cancelText="Cancelar"
      isSaving={false}
      errorFocusRequest={0}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...props}
    >
      <TextField label="Nombre" type="text" value="" onChange={vi.fn()} />
      <TextField
        label="Día"
        type="date"
        value=""
        error="Elige un día"
        onChange={vi.fn()}
      />
    </FormDialog>
  );
}

describe('FormDialog', () => {
  it('sends the form from its button', async () => {
    const onSubmit = vi.fn();
    render(buildDialog({ onSubmit }));

    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('closes from the cancel button', async () => {
    const onClose = vi.fn();
    render(buildDialog({ onClose }));

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('moves the focus to the first wrong field on request', () => {
    const { rerender } = render(buildDialog());
    expect(screen.getByLabelText('Día')).not.toHaveFocus();

    rerender(buildDialog({ errorFocusRequest: 1 }));

    expect(screen.getByLabelText('Día')).toHaveFocus();
  });

  it('blocks its buttons while it saves', () => {
    render(buildDialog({ isSaving: true }));

    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  });
});
