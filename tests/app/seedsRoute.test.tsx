import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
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
import { createTestQueryClient } from '../test-utils/createTestQueryClient';
import { stubFetchOk } from '../test-utils/stubFetch';
import { unmountAndRestoreGlobals } from '../test-utils/restoreGlobals';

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
  stubFetchOk({
    data: [],
    pagination: { page: 1, limit: 20, totalPages: 0, totalItems: 0 }
  });
});

afterEach(() => {
  unmountAndRestoreGlobals();
  clearStoredToken();
});

describe('/seeds route', () => {
  it('sends an anonymous visitor to /login without the «Semillas» link', async () => {
    const router = renderRoute('/seeds');

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(
      await screen.findByRole('heading', { name: t('auth.login') })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Semillas' })
    ).not.toBeInTheDocument();
  });

  it.each([
    ['user', VALID_TEST_TOKEN],
    ['admin', ADMIN_TEST_TOKEN]
  ])('shows seeds page and its nav link to a %s', async (_role, token) => {
    setStoredToken(token);

    renderRoute('/seeds');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Semillas' })
    ).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'Semillas' })) {
      expect(link).toHaveAttribute('href', '/seeds');
    }
  });
});
