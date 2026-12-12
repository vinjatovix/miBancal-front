import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import ReminderDeleteDialog from '../../../../src/pages/reminders/components/ReminderDeleteDialog/ReminderDeleteDialog';

function renderDialog(
  options: {
    isOpen?: boolean;
    isSubmitting?: boolean;
    onClose?: () => void;
    onConfirm?: () => void;
  } = {}
) {
  const onClose = options.onClose ?? vi.fn();
  const onConfirm = options.onConfirm ?? vi.fn();

  render(
    <ReminderDeleteDialog
      isOpen={options.isOpen ?? true}
      isSubmitting={options.isSubmitting}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );

  return { onClose, onConfirm };
}

describe('ReminderDeleteDialog', () => {
  it('renders alertdialog with warning and title', () => {
    renderDialog();

    expect(
      screen.getByRole('alertdialog', { name: '¿Borrar este recordatorio?' })
    ).toBeInTheDocument();
    expect(screen.getByText('No se puede deshacer.')).toBeInTheDocument();
  });

  it('calls onClose when clicking cancel button', async () => {
    const user = userEvent.setup();
    const { onClose, onConfirm } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('calls onConfirm when clicking confirm button', async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Borrar' }));

    expect(onConfirm).toHaveBeenCalled();
  });

  it('disables buttons and sets aria-busy while submitting', () => {
    renderDialog({ isSubmitting: true });

    const cancelButton = screen.getByRole('button', { name: 'Cancelar' });
    const confirmButton = screen.getByRole('button', { name: 'Borrar' });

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
});
