import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { t } from '../../src/i18n/core/t';
import { routes } from '../../src/app/router';
import { AuthProvider } from '../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../src/shared/auth/session';
import { ThemeProvider } from '../../src/shared/theme';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { createTestQueryClient } from '../test-utils/createTestQueryClient';
import { stubFetchOk } from '../test-utils/stubFetch';
import { unmountAndRestoreGlobals } from '../test-utils/restoreGlobals';

afterEach(() => {
  unmountAndRestoreGlobals();
  clearStoredToken();
});

function renderSignedInAt(path: string) {
  setStoredToken(VALID_TEST_TOKEN);
  stubFetchOk({});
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

describe('old beds routes', () => {
  it.each([['/beds'], ['/beds/123'], ['/no-existe']])(
    'shows the not found page at %s',
    async (path) => {
      const router = renderSignedInAt(path);

      expect(
        await screen.findByRole('heading', { name: t('notFound.title') })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: t('notFound.backHome') })
      ).toHaveAttribute('href', '/');
      expect(router.state.location.pathname).toBe(path);
    }
  );
});
