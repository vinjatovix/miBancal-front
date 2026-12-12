import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/config/env', () => ({
  GOOGLE_CLIENT_ID: undefined,
  GITHUB_CLIENT_ID: undefined,
  FEATURE_SSO_PREVIEW: false
}));

import Login from '../../../src/pages/auth/Login';
import * as authServiceModule from '../../../src/services/auth.service';
import { clearStoredToken } from '../../../src/shared/auth/session';
import { VALID_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

function TestApp() {
  return (
    <Routes>
      <Route path="/" element={<div>Página principal</div>} />
      <Route path="/login" element={<Login />} />
    </Routes>
  );
}

describe('Login Page without SSO providers', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it('omits SSO buttons, sso group, legal legend, and privacy notice region', () => {
    renderWithProviders(<TestApp />, { route: '/login' });

    expect(
      screen.queryByRole('region', {
        name: 'Información básica sobre protección de datos'
      })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: /continuar con google o github/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/al continuar con google o github/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /continuar con google/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /continuar con github/i })
    ).not.toBeInTheDocument();
  });

  it('allows successful login with email and password credentials', async () => {
    const user = userEvent.setup();
    const loginSpy = vi
      .spyOn(authServiceModule, 'login')
      .mockResolvedValueOnce({ token: VALID_TEST_TOKEN });

    renderWithProviders(<TestApp />, { route: '/login' });

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'user@example.com'
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Secret123!');

    const submitButton = screen.getByRole('button', { name: 'Iniciar sesión' });
    await user.click(submitButton);

    expect(loginSpy).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'Secret123!'
    });
    expect(await screen.findByText('Página principal')).toBeInTheDocument();
  });
});
