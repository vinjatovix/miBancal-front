import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/config/env', () => ({
  GOOGLE_CLIENT_ID: undefined,
  GITHUB_CLIENT_ID: undefined
}));

import Register from '../../../src/pages/auth/Register';
import * as authServiceModule from '../../../src/services/auth.service';
import { clearStoredToken } from '../../../src/shared/auth/session';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

function TestApp() {
  return (
    <Routes>
      <Route path="/" element={<div>Página principal</div>} />
      <Route path="/register" element={<Register />} />
    </Routes>
  );
}

describe('Register Page without SSO providers', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it('renders privacy notice before submit button and omits all SSO elements', () => {
    renderWithProviders(<TestApp />, { route: '/register' });

    const region = screen.getByRole('region', {
      name: 'Información básica sobre protección de datos'
    });
    const submitButton = screen.getByRole('button', { name: 'Crear cuenta' });

    expect(region).toBeInTheDocument();
    expect(submitButton).toBeInTheDocument();

    const regionToSubmit =
      region.compareDocumentPosition(submitButton) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    expect(Boolean(regionToSubmit)).toBe(true);

    expect(
      screen.queryByRole('button', { name: /continuar con google/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /continuar con github/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: /continuar con google o github/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/al continuar con google o github/i)
    ).not.toBeInTheDocument();
  });

  it('allows successful registration when terms checkbox is accepted', async () => {
    const user = userEvent.setup();
    const registerSpy = vi
      .spyOn(authServiceModule, 'register')
      .mockResolvedValueOnce(undefined);

    renderWithProviders(<TestApp />, { route: '/register' });

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'hortelano@example.com'
    );
    await user.type(screen.getByLabelText(/Nombre de usuario/i), 'hortelano');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123!');
    await user.type(
      screen.getByLabelText(/Repetir contraseña/i),
      'Password123!'
    );
    await user.click(
      screen.getByRole('checkbox', {
        name: /declaro que tengo al menos 14 años/i
      })
    );

    const submitButton = screen.getByRole('button', { name: 'Crear cuenta' });
    expect(submitButton).toBeEnabled();
    await user.click(submitButton);

    expect(registerSpy).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText('Revisa tu correo para activar la cuenta')
    ).toBeInTheDocument();
  });
});
