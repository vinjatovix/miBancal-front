import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ResetPassword from '../../../src/pages/auth/ResetPassword/ResetPassword';
import { clearStoredToken } from '../../../src/shared/auth/session';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import {
  errorResponse,
  okResponse,
  stubFetchSequence
} from '../../test-utils/stubFetch';

const LINK_TOKEN = 'reset-token-value';
const NEW_PASSWORD = 'NewPassword1!';
const SERVER_MESSAGE = 'The account was updated by another request';

describe('ResetPassword when the account changes at the same time', () => {
  beforeEach(() => {
    clearStoredToken();
    window.history.pushState(null, '', `/reset-password#token=${LINK_TOKEN}`);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps what was typed and allows a retry with the same link', async () => {
    const fetchMock = stubFetchSequence(
      errorResponse(409, { message: SERVER_MESSAGE }),
      { ...okResponse(undefined), status: 204 }
    );
    const user = userEvent.setup();
    renderWithProviders(<ResetPassword />, { route: '/reset-password' });
    const password = screen.getByLabelText('Nueva contraseña');
    const repeatPassword = screen.getByLabelText('Repetir nueva contraseña');
    const submit = screen.getByRole('button', { name: 'Confirmar contraseña' });
    await user.type(password, NEW_PASSWORD);
    await user.type(repeatPassword, NEW_PASSWORD);

    await user.click(submit);

    expect(
      await screen.findByText(
        'Tu contraseña no ha cambiado. Tu cuenta se estaba actualizando a la vez. Inténtalo de nuevo.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(SERVER_MESSAGE)).not.toBeInTheDocument();
    expect(password).toHaveValue(NEW_PASSWORD);
    expect(repeatPassword).toHaveValue(NEW_PASSWORD);

    await user.click(submit);

    expect(
      await screen.findByRole('heading', { name: 'Contraseña restablecida' })
    ).toBeInTheDocument();
    const sentTokens = fetchMock.mock.calls.map(
      ([, init]) => JSON.parse(String(init?.body)).token
    );
    expect(sentTokens).toEqual([LINK_TOKEN, LINK_TOKEN]);
  });
});
