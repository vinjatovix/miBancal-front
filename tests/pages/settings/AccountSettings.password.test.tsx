import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import '../../../src/i18n/messages/settings';
import AccountSettings from '../../../src/pages/settings/AccountSettings';
import * as authServiceModule from '../../../src/services/auth.service';
import { getStoredToken } from '../../../src/shared/auth/session';
import { ApiError } from '../../../src/shared/errors/ApiError';
import type { UpdatePasswordResponse } from '../../../src/types/auth';
import { SESSION_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import {
  CHANGE_PASSWORD_LOADING,
  changePasswordButton,
  NEW_PASSWORD,
  OLD_PASSWORD,
  passwordFields,
  submitPasswordChange
} from '../../fixtures/auth/passwordForm';
import { createDeferred } from '../../test-utils/createDeferred';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

const NOTICE =
  'Al cambiarla se cierran tus demás sesiones. La de este dispositivo sigue abierta.';
const SUCCESS = 'Contraseña cambiada. Hemos cerrado tus demás sesiones.';
const NOT_CHANGED =
  'Tu contraseña no ha cambiado. Tu cuenta se estaba actualizando a la vez. Inténtalo de nuevo.';

function renderSettings() {
  renderWithProviders(<AccountSettings />, {
    initialToken: SESSION_TEST_TOKEN
  });
  return userEvent.setup();
}

describe('AccountSettings: change of password', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tells which sessions close before the person sends anything', () => {
    renderSettings();

    expect(screen.getByText(NOTICE)).toBeVisible();
    expect(changePasswordButton().closest('form')).toHaveAccessibleDescription(
      NOTICE
    );
  });

  it('confirms the change and keeps this session open', async () => {
    vi.spyOn(authServiceModule, 'updatePassword').mockResolvedValue({
      message: 'Password updated'
    });
    const user = renderSettings();

    await submitPasswordChange(user);

    expect(await screen.findByText(SUCCESS)).toBeInTheDocument();
    expect(getStoredToken()).toBe(SESSION_TEST_TOKEN);
  });

  it('keeps what was typed on a 409 and allows a retry', async () => {
    const request = vi
      .spyOn(authServiceModule, 'updatePassword')
      .mockRejectedValueOnce(new ApiError('Concurrent update', 409))
      .mockResolvedValueOnce({ message: 'Password updated' });
    const user = renderSettings();

    await submitPasswordChange(user);

    expect(await screen.findByText(NOT_CHANGED)).toBeInTheDocument();
    expect(screen.queryByText('Concurrent update')).not.toBeInTheDocument();
    expect(
      passwordFields().map((field) => (field as HTMLInputElement).value)
    ).toEqual([OLD_PASSWORD, NEW_PASSWORD, NEW_PASSWORD]);
    await user.click(changePasswordButton());
    expect(await screen.findByText(SUCCESS)).toBeInTheDocument();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('shows and announces the progress of the change', async () => {
    const answer = createDeferred<UpdatePasswordResponse>();
    const request = vi
      .spyOn(authServiceModule, 'updatePassword')
      .mockReturnValue(answer.promise);
    const user = renderSettings();
    await submitPasswordChange(user);
    const button = screen.getByRole('button', {
      name: CHANGE_PASSWORD_LOADING
    });

    await user.click(button);

    expect(button).toBeDisabled();
    expect(request).toHaveBeenCalledOnce();
    expect(
      screen
        .getAllByRole('status')
        .some(({ textContent }) => textContent === CHANGE_PASSWORD_LOADING)
    ).toBe(true);
    await act(async () => answer.resolve({ message: 'Password updated' }));
    expect(changePasswordButton()).toBeEnabled();
  });
});
