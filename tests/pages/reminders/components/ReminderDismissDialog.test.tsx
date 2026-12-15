import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import ReminderDismissDialog from '../../../../src/pages/reminders/components/ReminderDismissDialog/ReminderDismissDialog';

function renderDialog(
  options: {
    isOpen?: boolean;
    isSubmitting?: boolean;
    errorMessage?: string;
    onClose?: () => void;
    onConfirm?: (reason: string | undefined) => void;
  } = {}
) {
  const onClose = options.onClose ?? vi.fn();
  const onConfirm = options.onConfirm ?? vi.fn();

  render(
    <ReminderDismissDialog
      isOpen={options.isOpen ?? true}
      isSubmitting={options.isSubmitting}
      errorMessage={options.errorMessage}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );

  return { onClose, onConfirm };
}

describe('ReminderDismissDialog', () => {
  it('renders role dialog with title and empty counter', () => {
    renderDialog();

    expect(
      screen.getByRole('dialog', { name: '¿Descartar este recordatorio?' })
    ).toBeInTheDocument();
    expect(screen.getByText('0/200')).toBeInTheDocument();
  });

  it('updates counter as user types in the textarea', async () => {
    const user = userEvent.setup();
    renderDialog();

    const textarea = screen.getByRole('textbox', {
      name: 'Motivo (opcional)'
    });
    await user.type(textarea, 'Lluvia');

    expect(screen.getByText('6/200')).toBeInTheDocument();
  });

  it('blocks submit and shows alert when reason exceeds 200 characters', async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();

    const textarea = screen.getByRole('textbox', {
      name: 'Motivo (opcional)'
    });
    await user.type(textarea, 'a'.repeat(201));
    await user.click(screen.getByRole('button', { name: 'Descartar' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Escribe 200 caracteres como máximo.'
    );
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('calls onClose without onConfirm when clicking cancel button', async () => {
    const user = userEvent.setup();
    const { onClose, onConfirm } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('submits without a reason when left untouched', async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Descartar' }));

    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });

  it.each([
    ['only spaces', '    ', undefined],
    ['valid text', '  Ya no hace falta  ', 'Ya no hace falta']
  ])('submits with %s passing %j', async (_label, input, expectedReason) => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();

    const textarea = screen.getByRole('textbox', {
      name: 'Motivo (opcional)'
    });
    await user.type(textarea, input);
    await user.click(screen.getByRole('button', { name: 'Descartar' }));

    expect(onConfirm).toHaveBeenCalledWith(expectedReason);
  });

  it('disables buttons and sets aria-busy on confirm button while submitting', () => {
    renderDialog({ isSubmitting: true });

    const cancelButton = screen.getByRole('button', { name: 'Cancelar' });
    const confirmButton = screen.getByRole('button', { name: 'Descartar' });

    expect(cancelButton).toBeDisabled();
    expect(confirmButton).toBeDisabled();
    expect(confirmButton).toHaveAttribute('aria-busy', 'true');
  });

  it('closes when pressing Escape key', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDialog();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
  });

  it('displays server error message when provided', () => {
    renderDialog({ errorMessage: 'Error del servidor al descartar' });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Error del servidor al descartar'
    );
  });
});
