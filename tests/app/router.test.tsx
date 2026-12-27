import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createMemoryRouter,
  RouterProvider,
  type RouteObject
} from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRoutes, routes } from '../../src/app/router';
import { t } from '../../src/i18n/core/t';
import '../../src/i18n/messages/designSystem';
import { AuthProvider } from '../../src/shared/auth/AuthContext';
import { ThemeProvider } from '../../src/shared/theme';
import {
  clearStoredToken,
  setStoredToken
} from '../../src/shared/auth/session';
import {
  ADMIN_TEST_TOKEN,
  VALID_TEST_TOKEN
} from '../fixtures/auth/authFixtures';
import { createTestQueryClient } from '../test-utils/createTestQueryClient';
import { stubFetchOk } from '../test-utils/stubFetch';
import {
  getUnexpectedErrorReports,
  silenceConsoleError,
  ThrowingChild
} from '../test-utils/unexpectedErrorReports';
import { buildPlant } from '../fixtures/plants/buildPlant';
import { unmountAndRestoreGlobals } from '../test-utils/restoreGlobals';

function renderRoute(path: string, routeObjects: RouteObject[] = routes) {
  const router = createMemoryRouter(routeObjects, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
  return router;
}

afterEach(unmountAndRestoreGlobals);

describe('router', () => {
  it('shows the not found page on an unknown route keeping the layout and the URL', () => {
    const router = renderRoute('/ruta-inventada');

    expect(
      screen.getByRole('heading', { level: 1, name: t('notFound.title') })
    ).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: t('app.nav.account_menu') })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/ruta-inventada');
    expect(router.state.historyAction).toBe('POP');
  });

  it('shows the offline page heading on the offline route', () => {
    renderRoute('/offline');

    expect(
      screen.getByRole('heading', { level: 1, name: t('offline.title') })
    ).toBeInTheDocument();
  });

  it('preserves the offline pathname in router state', () => {
    const router = renderRoute('/offline');

    expect(router.state.location.pathname).toBe('/offline');
  });

  it('shows the app error screen when a layout throws', async () => {
    const errorSpy = silenceConsoleError();
    const [mainRoute] = routes;
    const failingRoutes: RouteObject[] = [
      { ...mainRoute, element: <ThrowingChild /> }
    ];

    renderRoute('/plants', failingRoutes);

    expect(
      await screen.findByRole('heading', { name: t('errors.app.title') })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: t('errors.actions.reload') })
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(getUnexpectedErrorReports(errorSpy)).toEqual([
        expect.objectContaining({ kind: 'render', section: 'app' })
      ]);
    });
    errorSpy.mockRestore();
  });

  it.each([
    '/',
    '/plants',
    '/plants/678efda2-ac3d-4623-81cd-fc1d0ab80315',
    '/plant-relations',
    '/families',
    '/garden-inputs',
    '/login',
    '/register',
    '/activate',
    '/forgot-password',
    '/reset-password'
  ])(
    'mantiene la estructura uniforme de layout en la ruta %s',
    async (path) => {
      const listBody = {
        data: [],
        pagination: { page: 1, limit: 25, totalPages: 0, totalItems: 0 }
      };
      vi.stubGlobal(
        'fetch',
        vi.fn((url: string) =>
          Promise.resolve({
            ok: true,
            status: 200,
            statusText: '',
            headers: new Headers({ 'content-type': 'application/json' }),
            json: () =>
              Promise.resolve(
                /\/plants\/[0-9a-f-]{36}/.test(url) ? buildPlant() : listBody
              )
          })
        )
      );

      renderRoute(path);

      expect(await screen.findByRole('banner')).toBeInTheDocument();
      expect(
        await screen.findByRole('button', { name: t('app.nav.account_menu') })
      ).toBeInTheDocument();
      expect(await screen.findByRole('main')).toBeInTheDocument();
    }
  );

  it('lazy-resolves /plant-relations to the PlantRelationsPage', async () => {
    renderRoute('/plant-relations');

    expect(
      await screen.findByRole('heading', {
        name: t('plantRelations.title')
      })
    ).toBeInTheDocument();
  });

  it('lazy-resolves /forgot-password to the ForgotPassword page', async () => {
    renderRoute('/forgot-password');

    expect(
      await screen.findByRole('heading', { name: t('auth.forgot_title') })
    ).toBeInTheDocument();
  });

  it.each([
    ['without a session', false],
    ['with an active session', true]
  ])('lazy-resolves /reset-password %s', async (_, authenticated) => {
    if (authenticated) {
      setStoredToken(VALID_TEST_TOKEN);
    } else {
      clearStoredToken();
    }

    renderRoute('/reset-password');

    expect(
      await screen.findByRole('heading', { name: t('auth.reset_invalid_link') })
    ).toBeInTheDocument();
  });

  it('redirects unauthenticated access from /settings to /login', async () => {
    clearStoredToken();

    renderRoute('/settings');

    expect(
      await screen.findByRole('heading', { name: t('auth.login') })
    ).toBeInTheDocument();
  });

  it('lazy-resolves /settings to the AccountSettings page when authenticated', async () => {
    setStoredToken(VALID_TEST_TOKEN);

    renderRoute('/settings');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Configuración de la cuenta'
      })
    ).toBeInTheDocument();
  });

  it.each(['/plants/new', '/families/new'])(
    'redirects anonymous user from %s to /login',
    async (path) => {
      clearStoredToken();

      renderRoute(path);

      expect(
        await screen.findByRole('heading', { name: t('auth.login') })
      ).toBeInTheDocument();
    }
  );

  it.each(['/plants/new', '/families/new'])(
    'renders InsufficientPermissionsPage on %s for standard user role',
    async (path) => {
      setStoredToken(VALID_TEST_TOKEN);

      renderRoute(path);

      expect(
        await screen.findByRole('heading', {
          name: t('auth.insufficient_permissions.title')
        })
      ).toBeInTheDocument();
    }
  );

  it.each([
    ['/plants/new', 'Nueva planta'],
    ['/families/new', 'Nueva familia']
  ])(
    'renders creation page on %s for editor role',
    async (path, expectedHeading) => {
      setStoredToken(ADMIN_TEST_TOKEN);
      stubFetchOk({
        data: [],
        pagination: { page: 1, limit: 25, totalPages: 0, totalItems: 0 }
      });

      renderRoute(path);

      expect(
        await screen.findByRole('heading', { name: expectedHeading })
      ).toBeInTheDocument();
    }
  );

  it('renders design system catalog at /dev/design-system when IS_DEV_TOOLS is true', async () => {
    const devRoutes = createRoutes(true);

    renderRoute('/dev/design-system', devRoutes);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: t('dev.designSystem.title')
      })
    ).toBeInTheDocument();
  });

  it('renders not found page for /dev/design-system when IS_DEV_TOOLS is false', async () => {
    const prodRoutes = createRoutes(false);

    renderRoute('/dev/design-system', prodRoutes);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: t('notFound.title')
      })
    ).toBeInTheDocument();
  });

  it.each([
    ['/legal', 'Aviso Legal', false],
    ['/legal', 'Aviso Legal', true],
    ['/privacidad', 'Política de Privacidad', false],
    ['/privacidad', 'Política de Privacidad', true],
    ['/terminos', 'Términos de Uso', false],
    ['/terminos', 'Términos de Uso', true]
  ])(
    'renders %s with heading %s (authenticated: %s)',
    async (path, expectedHeading, isAuthenticated) => {
      clearStoredToken();
      if (isAuthenticated) {
        setStoredToken(VALID_TEST_TOKEN);
      }

      renderRoute(path);

      expect(
        await screen.findByRole('heading', { level: 1, name: expectedHeading })
      ).toBeInTheDocument();

      clearStoredToken();
    }
  );

  it('renders not found page for unknown subroute of legal /legal/otra', async () => {
    clearStoredToken();

    renderRoute('/legal/otra');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: t('notFound.title')
      })
    ).toBeInTheDocument();
  });

  it.each([
    ['/login', true],
    ['/register', true],
    ['/activate', false],
    ['/forgot-password', false],
    ['/reset-password', false],
    ['/reset-password?token=sample-token', false]
  ])(
    'renders legal footer nav in auth route %s (opens in new tab: %s)',
    async (path, expectedNewTab) => {
      clearStoredToken();

      renderRoute(path);

      const nav = await screen.findByRole('navigation', {
        name: 'Documentos legales'
      });
      const links = within(nav).getAllByRole('link');

      expect(links).toHaveLength(3);
      if (expectedNewTab) {
        expect(links[0]).toHaveAttribute('target', '_blank');
        expect(links[1]).toHaveAttribute('target', '_blank');
        expect(links[2]).toHaveAttribute('target', '_blank');
      } else {
        expect(links[0]).not.toHaveAttribute('target');
        expect(links[1]).not.toHaveAttribute('target');
        expect(links[2]).not.toHaveAttribute('target');
      }
    }
  );

  it('keeps legal footer opening in new tab when register displays success screen', async () => {
    const user = userEvent.setup();
    clearStoredToken();
    stubFetchOk({ message: 'ok' });

    renderRoute('/register');

    const emailInput = await screen.findByLabelText(/Correo electrónico/i);
    await user.type(emailInput, 'user@example.com');
    await user.type(screen.getByLabelText(/Nombre de usuario/i), 'usuario');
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

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText('Revisa tu correo para activar la cuenta')
    ).toBeInTheDocument();

    const nav = screen.getByRole('navigation', {
      name: 'Documentos legales'
    });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute('target', '_blank');
  });

  it('does not render legal footer on /auth/github/callback', async () => {
    clearStoredToken();

    renderRoute('/auth/github/callback');

    await waitFor(() => {
      expect(
        screen.queryByRole('navigation', {
          name: 'Documentos legales'
        })
      ).not.toBeInTheDocument();
    });
  });
});
