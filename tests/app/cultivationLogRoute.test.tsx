import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
  stubFetchByRequest,
  stubFetchOk
} from '../test-utils/stubFetch';

const EMPTY_PAGE = { data: [], pagination: { limit: 25 } };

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

beforeEach(() => {
  sessionStorage.clear();
  clearStoredToken();
  stubFetchOk({ data: [], pagination: { limit: 25 } });
});

afterEach(() => {
  vi.unstubAllGlobals();
  clearStoredToken();
});

describe('/cultivation-log route', () => {
  it('sends an anonymous visitor to /login without the «Cuaderno» link', async () => {
    const router = renderRoute('/cultivation-log');

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(
      await screen.findByRole('heading', { name: t('auth.login') })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Cuaderno' })
    ).not.toBeInTheDocument();
  });

  it.each([
    ['user', VALID_TEST_TOKEN],
    ['admin', ADMIN_TEST_TOKEN]
  ])('shows the log and its nav link to a %s', async (_role, token) => {
    setStoredToken(token);

    renderRoute('/cultivation-log');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Cuaderno de cultivo'
      })
    ).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'Cuaderno' })) {
      expect(link).toHaveAttribute('href', '/cultivation-log');
    }
  });

  it('sends the person to /login when the session expires on saving', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    serveGardenAndExpireOnSave();
    const user = userEvent.setup();
    const router = renderRoute('/cultivation-log');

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
