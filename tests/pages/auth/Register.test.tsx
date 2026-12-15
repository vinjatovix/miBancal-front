import {
  act,
  fireEvent,
  screen,
  waitFor,
  within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/config/env', () => ({
  GOOGLE_CLIENT_ID: 'test-client-id',
  GITHUB_CLIENT_ID: 'test-github-client-id'
}));
vi.mock('../../../src/shared/auth/googleSdk', () => ({
  loadGoogleSdk: vi.fn().mockResolvedValue(undefined)
}));

import Register from '../../../src/pages/auth/Register';
import * as authServiceModule from '../../../src/services/auth.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../src/shared/errors/NetworkError';
import { t } from '../../../src/i18n/core/t';
import { TERMS_OF_USE_VERSION } from '../../../src/shared/legal/legalDocuments';
import { LEGAL_OWNER_NAME } from '../../../src/shared/legal/legalIdentity';
import { VALID_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

function TestApp() {
  return (
    <Routes>
      <Route path="/" element={<div>Página principal</div>} />
      <Route path="/login" element={<div>Página de login</div>} />
      <Route path="/register" element={<Register />} />
    </Routes>
  );
}

async function fillRegistrationForm(
  user: ReturnType<typeof userEvent.setup>,
  options: { acceptTerms?: boolean } = { acceptTerms: true }
): Promise<void> {
  await user.type(
    screen.getByLabelText(/Correo electrónico/i),
    'hortelano@example.com'
  );
  await user.type(screen.getByLabelText(/Nombre de usuario/i), 'hortelano');
  await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123!');
  await user.type(screen.getByLabelText(/Repetir contraseña/i), 'Password123!');
  if (options.acceptTerms) {
    await user.click(
      screen.getByRole('checkbox', {
        name: /declaro que tengo al menos 14 años/i
      })
    );
  }
}

describe('Register Page', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it('redirects to home if user is already authenticated', () => {
    setStoredToken(VALID_TEST_TOKEN);

    renderWithProviders(<TestApp />, { route: '/register' });

    expect(screen.getByText('Página principal')).toBeInTheDocument();
  });

  it('redirects to home when remote SESSION_LOGIN event is received', async () => {
    renderWithProviders(<TestApp />, { route: '/register' });

    expect(
      screen.getByRole('button', { name: 'Crear cuenta' })
    ).toBeInTheDocument();

    act(() => {
      const channel = new BroadcastChannel('agro_session_sync');
      channel.postMessage({
        type: 'SESSION_LOGIN',
        eventId: '00000000-0000-4000-8000-000000000202',
        timestamp: Date.now(),
        token: VALID_TEST_TOKEN
      });
      channel.close();
    });

    await waitFor(() => {
      expect(screen.getByText('Página principal')).toBeInTheDocument();
    });
  });

  it('keeps submit button disabled when form fields are missing', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestApp />, { route: '/register' });

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'hortelano@example.com'
    );

    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();
  });

  it('enables submit button when all fields are valid and terms are accepted', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user);

    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeEnabled();
  });

  it.each([
    ['weak password', 'abc', 'Débil'],
    ['medium password', 'Password12', 'Media'],
    ['strong password', 'Password123!', 'Fuerte']
  ])(
    'displays %s strength indicator (%s)',
    async (_, passwordValue, expectedLabel) => {
      const user = userEvent.setup();
      renderWithProviders(<TestApp />, { route: '/register' });

      await user.type(screen.getByLabelText(/^Contraseña/i), passwordValue);

      expect(screen.getByText(expectedLabel)).toBeInTheDocument();
    }
  );

  it('displays static password requirements hint by default', () => {
    renderWithProviders(<TestApp />, { route: '/register' });

    const hint = screen.getByText(
      'La contraseña debe tener entre 8 y 64 caracteres e incluir mayúscula, minúscula, número y carácter especial.'
    );

    expect(hint).toHaveClass('auth-field-hint');
  });

  it('does not display redundant red error copy when password does not meet complexity', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestApp />, { route: '/register' });
    const passwordInput = screen.getByLabelText(/^Contraseña/i);

    await user.type(passwordInput, 'WeakPass1');

    expect(
      screen.queryByText(
        'La contraseña debe tener entre 8 y 64 caracteres e incluir mayúscula, minúscula, número y carácter especial.',
        { selector: '.auth-error-text' }
      )
    ).not.toBeInTheDocument();
  });

  it.each([
    ['email', /Correo electrónico/i],
    ['username', /Nombre de usuario/i],
    ['password', /^Contraseña/i],
    ['repeat password', /Repetir contraseña/i]
  ])(
    'does not display Campo obligatorio on initial keystroke for %s',
    async (_, label) => {
      const user = userEvent.setup();
      renderWithProviders(<TestApp />, { route: '/register' });
      const input = screen.getByLabelText(label);

      await user.type(input, 'a');

      expect(screen.queryByText('Campo obligatorio')).not.toBeInTheDocument();
    }
  );

  it.each([
    ['email', /Correo electrónico/i],
    ['username', /Nombre de usuario/i],
    ['password', /^Contraseña/i],
    ['repeat password', /Repetir contraseña/i]
  ])(
    'displays Campo obligatorio when %s field has been typed into and then cleared',
    async (_, label) => {
      const user = userEvent.setup();
      renderWithProviders(<TestApp />, { route: '/register' });
      const input = screen.getByLabelText(label);
      await user.type(input, 'a');

      await user.clear(input);

      expect(await screen.findByText('Campo obligatorio')).toBeInTheDocument();
    }
  );

  it.each([
    ['email', /Correo electrónico/i],
    ['username', /Nombre de usuario/i],
    ['password', /^Contraseña/i],
    ['repeat password', /Repetir contraseña/i]
  ])(
    'displays Campo obligatorio when %s field is blurred while empty',
    async (_, label) => {
      const user = userEvent.setup();
      renderWithProviders(<TestApp />, { route: '/register' });
      const input = screen.getByLabelText(label);

      await user.click(input);
      await user.tab();

      expect(await screen.findByText('Campo obligatorio')).toBeInTheDocument();
    }
  );

  it('shows password mismatch error in real time when repeat password does not match', async () => {
    const user = userEvent.setup();

    renderWithProviders(<TestApp />, { route: '/register' });

    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123!');
    await user.type(
      screen.getByLabelText(/Repetir contraseña/i),
      'DifferentPass123!'
    );

    expect(
      await screen.findByText('Las contraseñas no coinciden')
    ).toBeInTheDocument();
  });

  it('submits valid registration and shows neutral confirmation message', async () => {
    const user = userEvent.setup();
    const registerSpy = vi
      .spyOn(authServiceModule, 'register')
      .mockResolvedValueOnce(undefined);

    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user);

    const submitButton = screen.getByRole('button', { name: 'Crear cuenta' });
    expect(submitButton).toBeEnabled();
    await user.click(submitButton);

    expect(registerSpy).toHaveBeenCalledTimes(1);
    const dto = registerSpy.mock.calls[0][0];
    expect(dto.email).toBe('hortelano@example.com');
    expect(dto.username).toBe('hortelano');
    expect(dto.password).toBe('Password123!');
    expect(dto.repeatPassword).toBe('Password123!');
    expect(typeof dto.id).toBe('string');
    expect(dto.id).toHaveLength(36);

    expect(
      await screen.findByText('Revisa tu correo para activar la cuenta')
    ).toBeInTheDocument();
    expect(sessionStorage.getItem('auth_token')).toBeNull();
  });

  it('disables submit button when username has fewer than 4 characters', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authServiceModule, 'register');

    renderWithProviders(<TestApp />, { route: '/register' });
    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'hortelano@example.com'
    );
    await user.type(screen.getByLabelText(/Nombre de usuario/i), 'abc');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123!');
    await user.type(
      screen.getByLabelText(/Repetir contraseña/i),
      'Password123!'
    );

    const submitButton = screen.getByRole('button', { name: 'Crear cuenta' });
    expect(submitButton).toBeDisabled();
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('disables submit button when username exceeds 20 characters', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authServiceModule, 'register');

    renderWithProviders(<TestApp />, { route: '/register' });
    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'hortelano@example.com'
    );
    await user.type(
      screen.getByLabelText(/Nombre de usuario/i),
      'a'.repeat(21)
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123!');
    await user.type(
      screen.getByLabelText(/Repetir contraseña/i),
      'Password123!'
    );

    const submitButton = screen.getByRole('button', { name: 'Crear cuenta' });
    expect(submitButton).toBeDisabled();
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('displays username requirements error when username has fewer than 4 characters and is blurred', async () => {
    const user = userEvent.setup();

    renderWithProviders(<TestApp />, { route: '/register' });
    const usernameInput = screen.getByLabelText(/Nombre de usuario/i);
    await user.type(usernameInput, 'a');

    await user.tab();

    expect(
      await screen.findByText(
        'El nombre de usuario debe tener entre 4 y 20 caracteres.'
      )
    ).toBeInTheDocument();
  });

  it('does not send register request when submitting form with username with fewer than 4 characters', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authServiceModule, 'register');

    renderWithProviders(<TestApp />, { route: '/register' });
    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      'hortelano@example.com'
    );
    await user.type(screen.getByLabelText(/Nombre de usuario/i), 'a');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123!');
    await user.type(
      screen.getByLabelText(/Repetir contraseña/i),
      'Password123!'
    );
    const form = screen
      .getByRole('button', { name: 'Crear cuenta' })
      .closest('form');

    if (!form) {
      throw new Error('Form element not found');
    }
    fireEvent.submit(form);

    expect(registerSpy).not.toHaveBeenCalled();
    expect(
      await screen.findByText(
        'El nombre de usuario debe tener entre 4 y 20 caracteres.'
      )
    ).toBeInTheDocument();
  });

  it('handles 409 conflict by marking username in use', async () => {
    const user = userEvent.setup();
    vi.spyOn(authServiceModule, 'register').mockRejectedValueOnce(
      new ApiError('Username already in use', 409)
    );

    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user);
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText(
        'El nombre de usuario ya está en uso. Por favor, elige otro.'
      )
    ).toBeInTheDocument();
  });

  it('handles 429 rate limit error', async () => {
    const user = userEvent.setup();
    vi.spyOn(authServiceModule, 'register').mockRejectedValueOnce(
      new ApiError('Too many requests', 429)
    );

    const { container } = renderWithProviders(<TestApp />, {
      route: '/register'
    });

    await fillRegistrationForm(user);
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    const toastAlert = await screen.findByRole('alert');
    expect(toastAlert).toBeInTheDocument();
    expect(toastAlert).toHaveClass('toast-item--error');
    expect(
      screen.getByText(t('errors.tooManyRequests.message'))
    ).toBeInTheDocument();
    expect(container.querySelector('.auth-alert-error')).toBeNull();
  });

  it('renders link to login page', () => {
    renderWithProviders(<TestApp />, { route: '/register' });

    const loginLink = screen.getByRole('link', {
      name: /¿Ya tienes cuenta\? Inicia sesión/i
    });
    expect(loginLink).toBeInTheDocument();
    expect(loginLink).toHaveAttribute('href', '/login');
  });
});

describe('Register Page - password visibility toggle', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it.each([
    ['password field', /^Contraseña/i],
    ['repeat password field', /Repetir contraseña/i]
  ])('renders %s initially masked with type password (C6)', (_, labelRegex) => {
    renderWithProviders(<TestApp />, { route: '/register' });

    const input = screen.getByLabelText(labelRegex);

    expect(input).toHaveAttribute('type', 'password');
  });

  it('renders two toggle buttons with accessible name Mostrar contraseña (C6)', () => {
    renderWithProviders(<TestApp />, { route: '/register' });

    const toggleButtons = screen.getAllByRole('button', {
      name: 'Mostrar contraseña'
    });

    expect(toggleButtons).toHaveLength(2);
  });

  it.each([
    {
      target: 'password field',
      toggleIndex: 0,
      expectedPasswordType: 'text',
      expectedRepeatType: 'password'
    },
    {
      target: 'repeat password field',
      toggleIndex: 1,
      expectedPasswordType: 'password',
      expectedRepeatType: 'text'
    }
  ])(
    'toggles $target independently without affecting sibling field (C7)',
    async ({ toggleIndex, expectedPasswordType, expectedRepeatType }) => {
      const user = userEvent.setup();
      renderWithProviders(<TestApp />, { route: '/register' });
      const passwordInput = screen.getByLabelText(/^Contraseña/i);
      const repeatPasswordInput = screen.getByLabelText(/Repetir contraseña/i);
      await user.type(passwordInput, 'Clave123!A');
      await user.type(repeatPasswordInput, 'Clave123!A');
      const toggleButtons = screen.getAllByRole('button', {
        name: 'Mostrar contraseña'
      });

      await user.click(toggleButtons[toggleIndex]);

      expect(passwordInput).toHaveAttribute('type', expectedPasswordType);
      expect(repeatPasswordInput).toHaveAttribute('type', expectedRepeatType);
    }
  );
});

describe('Register Page - SSO Error Handling & Placement', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
    vi.restoreAllMocks();
    Object.defineProperty(window, 'location', {
      value: {
        origin: 'http://localhost:3000',
        pathname: '/register',
        href: ''
      },
      writable: true
    });
  });

  it('renders error toast instead of inline alert when arriving with ssoError', async () => {
    const { container } = renderWithProviders(<TestApp />, {
      route: {
        pathname: '/register',
        state: { ssoError: 'Error en proveedor SSO' }
      }
    });

    const alert = await screen.findByRole('alert');

    expect(alert).toHaveClass('toast-item--error');
    expect(alert).toHaveTextContent('Error en proveedor SSO');
    expect(container.querySelector('.auth-sso-alert-error')).toBeNull();
    expect(container.querySelector('.auth-alert-error')).toBeNull();
  });

  it('renders error toast without inline form alert when registration fails with 429', async () => {
    const user = userEvent.setup();
    vi.spyOn(authServiceModule, 'register').mockRejectedValueOnce(
      new ApiError('Too many requests', 429)
    );
    const { container } = renderWithProviders(<TestApp />, {
      route: '/register'
    });

    await fillRegistrationForm(user);
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    const alert = await screen.findByRole('alert');

    expect(alert).toHaveClass('toast-item--error');
    expect(container.querySelector('.auth-alert-error')).toBeNull();
  });

  it('dismisses sso error alert when clicking sso button container', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestApp />, {
      route: {
        pathname: '/register',
        state: { ssoError: 'Error inicial' }
      }
    });

    const githubButton = screen.getByRole('button', {
      name: /continuar con github/i
    });
    await user.click(githubButton);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('dismisses sso error alert when submitting registration form', async () => {
    const user = userEvent.setup();
    vi.spyOn(authServiceModule, 'register').mockResolvedValueOnce(undefined);
    renderWithProviders(<TestApp />, {
      route: {
        pathname: '/register',
        state: { ssoError: 'Error inicial' }
      }
    });

    await fillRegistrationForm(user);
    const submitButton = screen.getByRole('button', { name: 'Crear cuenta' });
    await user.click(submitButton);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('sends the accepted terms version when signing up via Google SSO', async () => {
    let capturedCallback: ((res: { credential: string }) => void) | undefined;
    vi.stubGlobal('google', {
      accounts: {
        id: {
          initialize: vi.fn(
            (config: { callback: (res: { credential: string }) => void }) => {
              capturedCallback = config.callback;
            }
          ),
          renderButton: vi.fn(),
          prompt: vi.fn()
        }
      }
    });
    const authSpy = vi
      .spyOn(authServiceModule, 'authenticateWithGoogle')
      .mockResolvedValueOnce({ token: VALID_TEST_TOKEN });
    renderWithProviders(<TestApp />, { route: '/register' });
    await waitFor(() => expect(capturedCallback).toBeDefined());

    await act(async () => {
      capturedCallback?.({ credential: 'test-id-token' });
    });

    expect(await screen.findByText('Página principal')).toBeInTheDocument();
    expect(authSpy).toHaveBeenCalledWith({
      idToken: 'test-id-token',
      acceptedTermsVersion: TERMS_OF_USE_VERSION
    });
  });

  it('displays error toast when Google SSO encounters network failure', async () => {
    let capturedCallback: ((res: { credential: string }) => void) | undefined;
    vi.stubGlobal('google', {
      accounts: {
        id: {
          initialize: vi.fn(
            (config: { callback: (res: { credential: string }) => void }) => {
              capturedCallback = config.callback;
            }
          ),
          renderButton: vi.fn(),
          prompt: vi.fn()
        }
      }
    });
    vi.spyOn(authServiceModule, 'authenticateWithGoogle').mockRejectedValueOnce(
      new NetworkError(new Error('Network request failed'))
    );

    const { container } = renderWithProviders(<TestApp />, {
      route: '/register'
    });

    await waitFor(() => expect(capturedCallback).toBeDefined());

    await act(async () => {
      capturedCallback?.({ credential: 'test-id-token' });
    });

    const alert = await screen.findByRole('alert');

    expect(alert).toHaveClass('toast-item--error');
    expect(alert).toHaveTextContent(t('auth.sso_unavailable'));
    expect(container.querySelector('.auth-sso-alert-error')).toBeNull();
  });

  it('preserves location state when navigating to login from register footer', async () => {
    const user = userEvent.setup();

    function AppWithLoginState() {
      const location = useLocation();
      return (
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route
            path="/login"
            element={
              <span data-testid="login-state">
                {JSON.stringify(location.state)}
              </span>
            }
          />
        </Routes>
      );
    }

    renderWithProviders(<AppWithLoginState />, {
      route: {
        pathname: '/register',
        state: {
          from: '/plants/tomate',
          scrollY: 420
        }
      }
    });

    const loginLink = screen.getByRole('link', {
      name: /¿Ya tienes cuenta\? Inicia sesión/i
    });
    await user.click(loginLink);

    expect(screen.getByTestId('login-state').textContent).toBe(
      JSON.stringify({ from: '/plants/tomate', scrollY: 420 })
    );
  });
});

describe('Register Page - Legal terms acceptance (US1)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it('renders terms checkbox unchecked and required by default', () => {
    renderWithProviders(<TestApp />, { route: '/register' });

    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });

    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeRequired();
  });

  it('disables submit button and shows accessible hint when form is valid but terms are unaccepted, then enables button when checked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user, { acceptTerms: false });

    const submitButton = screen.getByRole('button', { name: 'Crear cuenta' });
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveAccessibleDescription(
      'Para crear la cuenta, marca la casilla de aceptación de las condiciones.'
    );

    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });
    await user.click(checkbox);

    expect(document.getElementById('register-submit-hint')).toBeInTheDocument();
    expect(submitButton).toHaveAccessibleDescription('');
    expect(submitButton).toBeEnabled();
  });

  it('shows required error when checkbox is toggled or blurred without checking, and hides error when checked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestApp />, { route: '/register' });

    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });

    await user.click(checkbox);
    await user.click(checkbox);

    expect(
      screen.getByText('Debes marcar esta casilla para crear la cuenta.')
    ).toBeInTheDocument();

    await user.click(checkbox);

    expect(
      screen.queryByText('Debes marcar esta casilla para crear la cuenta.')
    ).not.toBeInTheDocument();
  });

  it('does not call register API when pressing Enter in an input field while terms are unaccepted', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authServiceModule, 'register');
    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user, { acceptTerms: false });
    const emailInput = screen.getByLabelText(/Correo electrónico/i);
    await user.type(emailInput, '{Enter}');

    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('sends exact payload keys matching OpenAPI specification with the accepted terms version', async () => {
    const user = userEvent.setup();
    const registerSpy = vi
      .spyOn(authServiceModule, 'register')
      .mockResolvedValueOnce(undefined);
    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user, { acceptTerms: true });
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(registerSpy).toHaveBeenCalledTimes(1);
    const sentPayload = registerSpy.mock.calls[0][0];
    const payloadKeys = Object.keys(sentPayload).sort();
    expect(payloadKeys).toEqual([
      'acceptedTermsVersion',
      'email',
      'id',
      'password',
      'repeatPassword',
      'username'
    ]);
    expect(sentPayload.acceptedTermsVersion).toBe(TERMS_OF_USE_VERSION);
  });

  it('preserves form fields and checked terms after 409 conflict error', async () => {
    const user = userEvent.setup();
    vi.spyOn(authServiceModule, 'register').mockRejectedValueOnce(
      new ApiError('Username already in use', 409)
    );
    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user, { acceptTerms: true });
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText(
        'El nombre de usuario ya está en uso. Por favor, elige otro.'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', {
        name: /declaro que tengo al menos 14 años/i
      })
    ).toBeChecked();
    expect(screen.getByLabelText(/Correo electrónico/i)).toHaveValue(
      'hortelano@example.com'
    );
    expect(screen.getByLabelText(/Nombre de usuario/i)).toHaveValue(
      'hortelano'
    );
  });

  it('does not toggle checkbox or modify form data or write to storage when clicking a terms link in the label', async () => {
    const user = userEvent.setup();
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user, { acceptTerms: false });
    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });
    const checkboxRow = checkbox.closest('.auth-checkbox-row');
    if (!(checkboxRow instanceof HTMLElement)) {
      throw new Error('Checkbox row not found or not an HTMLElement');
    }
    const termsLink = within(checkboxRow).getByRole('link', {
      name: 'Términos de Uso (se abre en una pestaña nueva)'
    });
    await user.click(termsLink);

    expect(checkbox).not.toBeChecked();
    expect(screen.getByLabelText(/Correo electrónico/i)).toHaveValue(
      'hortelano@example.com'
    );
    expect(storageSpy).not.toHaveBeenCalled();

    storageSpy.mockRestore();
  });

  it('resets terms acceptance to unchecked when unmounting and remounting', async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<TestApp />, {
      route: '/register'
    });

    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });
    await user.click(checkbox);
    expect(checkbox).toBeChecked();

    unmount();

    renderWithProviders(<TestApp />, { route: '/register' });
    const remountedCheckbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });
    expect(remountedCheckbox).not.toBeChecked();
  });
});

describe('Register Page - Basic privacy notice (US3)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it('renders privacy notice region with matching controller owner and accessible link', () => {
    renderWithProviders(<TestApp />, { route: '/register' });

    const region = screen.getByRole('region', {
      name: 'Información básica sobre protección de datos'
    });
    expect(region).toBeInTheDocument();

    const expectedController = `${LEGAL_OWNER_NAME}, titular de mibancal.`;
    expect(within(region).getByText(expectedController)).toBeInTheDocument();

    const privacyLink = within(region).getByRole('link', {
      name: 'Política de Privacidad (se abre en una pestaña nueva)'
    });
    expect(privacyLink).toHaveAttribute('href', '/privacidad');
    expect(privacyLink).toHaveAttribute('target', '_blank');
  });

  it('maintains strict DOM reading order: checkbox -> privacy region -> submit button -> sso group with legend -> sso buttons', () => {
    const { container } = renderWithProviders(<TestApp />, {
      route: '/register'
    });

    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });
    const region = screen.getByRole('region', {
      name: 'Información básica sobre protección de datos'
    });
    const submitButton = screen.getByRole('button', { name: 'Crear cuenta' });
    const ssoGroup = screen.getByRole('group', {
      name: 'Continuar con Google o GitHub'
    });
    const ssoButtons = container.querySelector('.auth-sso-buttons');

    if (!ssoButtons) {
      throw new Error('SSO buttons not found');
    }

    const checkboxToRegion =
      checkbox.compareDocumentPosition(region) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    const regionToSubmit =
      region.compareDocumentPosition(submitButton) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    const submitToGroup =
      submitButton.compareDocumentPosition(ssoGroup) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    const groupToButtons =
      ssoGroup.compareDocumentPosition(ssoButtons) &
      Node.DOCUMENT_POSITION_FOLLOWING;

    expect(Boolean(checkboxToRegion)).toBe(true);
    expect(Boolean(regionToSubmit)).toBe(true);
    expect(Boolean(submitToGroup)).toBe(true);
    expect(Boolean(groupToButtons)).toBe(true);

    expect(ssoGroup).toHaveAccessibleDescription(
      'Al continuar con Google o GitHub, declaras tener al menos 14 años, aceptas los Términos de Uso (se abre en una pestaña nueva) y confirmas haber leído la Política de Privacidad (se abre en una pestaña nueva)'
    );

    const checkboxLabel = checkbox.closest('label') ?? checkbox.parentElement!;
    expect(
      within(checkboxLabel).getByRole('link', {
        name: 'Términos de Uso (se abre en una pestaña nueva)'
      })
    ).toBeInTheDocument();
    expect(
      within(region).getByRole('link', {
        name: 'Política de Privacidad (se abre en una pestaña nueva)'
      })
    ).toBeInTheDocument();
    expect(
      within(ssoGroup).getByRole('link', {
        name: 'Términos de Uso (se abre en una pestaña nueva)'
      })
    ).toBeInTheDocument();
  });

  it('preserves form fields and accepted terms when clicking a link in the sso legend', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestApp />, { route: '/register' });

    await fillRegistrationForm(user, { acceptTerms: true });

    const ssoGroup = screen.getByRole('group', {
      name: 'Continuar con Google o GitHub'
    });
    const termsLink = within(ssoGroup).getByRole('link', {
      name: 'Términos de Uso (se abre en una pestaña nueva)'
    });
    expect(termsLink).toHaveAttribute('target', '_blank');

    await user.click(termsLink);

    expect(
      screen.getByRole('checkbox', {
        name: /declaro que tengo al menos 14 años/i
      })
    ).toBeChecked();
    expect(screen.getByLabelText(/Correo electrónico/i)).toHaveValue(
      'hortelano@example.com'
    );
  });
});
