import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

export const OLD_PASSWORD = 'OldPassword1!';
export const NEW_PASSWORD = 'NewPassword1!';
export const CHANGE_PASSWORD_LOADING = 'Cambiando contraseña…';

export function passwordFields() {
  return [
    screen.getByLabelText('Contraseña actual'),
    screen.getByLabelText('Nueva contraseña'),
    screen.getByLabelText('Confirmar nueva contraseña')
  ];
}

export function changePasswordButton() {
  return screen.getByRole('button', { name: 'Cambiar contraseña' });
}

export async function submitPasswordChange(user: UserEvent) {
  const [oldField, newField, repeatField] = passwordFields();
  await user.type(oldField, OLD_PASSWORD);
  await user.type(newField, NEW_PASSWORD);
  await user.type(repeatField, NEW_PASSWORD);
  await user.click(changePasswordButton());
}
