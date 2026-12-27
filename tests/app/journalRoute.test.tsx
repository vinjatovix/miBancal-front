import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { routes } from '../../src/app/router';
import { t } from '../../src/i18n/core/t';
import { AuthProvider } from '../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../src/shared/auth/session';
import { ThemeProvider } from '../../src/shared/theme';
import {
  ADMIN_TEST_TOKEN,
  VALID_TEST_TOKEN
} from '../fixtures/auth/authFixtures';
import { buildLogBed } from '../fixtures/cultivationLog/buildLogGarden';
import { createTestQueryClient } from '../test-utils/createTestQueryClient';
import {
  errorResponse,
  okResponse,
  stubFetchByRequest
} from '../test-utils/stubFetch';
import { unmountAndRestoreGlobals } from '../test-utils/restoreGlobals';

const EMPTY_PAGE = {
  data: [],
  pagination: { page: 1, limit: 50, totalPages: 0, totalItems: 0 }
};

function serveEmptyGarden() {
  stubFetchByRequest((url) =>
    okResponse(url.includes('/api/v1/beds') ? [] : EMPTY_PAGE)
  );
}

function serveGardenAndExpireOnSave() {
  stubFetchByRequest((url, init) => {
    if (init?.method === 'POST' && url.includes('/cultivation-log-entries')) {
      return errorResponse(401, { message: 'Unauthorized' });
    }
    if (url.includes('/api/v1/beds')) return okResponse([buildLogBed()]);
    return okResponse(EMPTY_PAGE);
  });
}

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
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

function locationFrom(state: unknown) {
  const { from } = (state ?? {}) as {
    from?: { pathname: string; search: string };
  };
  return from ? `${from.pathname}${from.search}` : undefined;
}

beforeEach(() => {
  sessionStorage.clear();
  clearStoredToken();
  serveEmptyGarden();
});

afterEach(() => {
  unmountAndRestoreGlobals();
  clearStoredToken();
});

describe('/journal route', () => {
  it('sends an anonymous visitor to /login without the «Diario» link', async () => {
    const router = renderRoute('/journal');

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(locationFrom(router.state.location.state)).toBe('/journal');
    expect(
      await screen.findByRole('heading', { name: t('auth.login') })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Diario' })
    ).not.toBeInTheDocument();
  });

  it.each([
    ['user', VALID_TEST_TOKEN],
    ['admin', ADMIN_TEST_TOKEN]
  ])(
    'shows the journal and its active nav link to a %s',
    async (_role, token) => {
      setStoredToken(token);

      renderRoute('/journal');

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Diario' })
      ).toBeInTheDocument();
      await waitFor(() => expect(document.title).toBe('Diario · MiBancal'));
      const links = screen.getAllByRole('link', { name: 'Diario' });
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        expect(link).toHaveAttribute('href', '/journal');
        expect(link).toHaveAttribute('aria-current', 'page');
      }
      expect(
        screen.queryByRole('link', { name: 'Agenda' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: 'Cuaderno' })
      ).not.toBeInTheDocument();
    }
  );

  it.each(['/journal/x', '/reminders/x', '/cultivation-log/x'])(
    'shows the not found page on %s',
    async (path) => {
      setStoredToken(VALID_TEST_TOKEN);

      renderRoute(path);

      expect(
        await screen.findByRole('heading', { name: t('notFound.title') })
      ).toBeInTheDocument();
    }
  );

  it('sends an anonymous visitor of /reminders to /login and back to the agenda', async () => {
    const router = renderRoute('/reminders');

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(locationFrom(router.state.location.state)).toBe(
      '/journal?tab=agenda'
    );
  });

  it('sends the person to /login when the session expires on saving', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    serveGardenAndExpireOnSave();
    const user = userEvent.setup();
    const router = renderRoute('/journal');

    await user.click(
      await screen.findByRole('button', { name: 'Anotar labor' })
    );
    const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
    await user.selectOptions(
      await within(dialog).findByRole('combobox', { name: 'Bancal' }),
      'Bancal norte · Huerto Norte'
    );
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Labor' }),
      'Riego'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });
});
