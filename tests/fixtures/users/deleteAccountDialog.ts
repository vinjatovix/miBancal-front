import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

const CONFIRMATION_WORD = 'ELIMINAR';

export function deletionDialog() {
  return within(screen.getByRole('dialog'));
}

export function confirmationInput() {
  return deletionDialog().getByLabelText('Escribe ELIMINAR para confirmar');
}

export function confirmDeletionButton() {
  return deletionDialog().getByRole('button', {
    name: 'Borrar cuenta definitivamente'
  });
}

export async function openDeletionDialog(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Borrar mi cuenta' }));
}

export async function typeConfirmation(user: UserEvent) {
  await user.type(confirmationInput(), CONFIRMATION_WORD);
}

export async function requestDeletion(user: UserEvent) {
  await openDeletionDialog(user);
  await typeConfirmation(user);
  await user.click(confirmDeletionButton());
}
