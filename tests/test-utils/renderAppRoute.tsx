import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import { routes } from '../../src/app/router';
import { AuthProvider } from '../../src/shared/auth/AuthContext';
import { ThemeProvider } from '../../src/shared/theme';
import { ToastProvider } from '../../src/shared/toast/ToastContext';
import { createTestQueryClient } from './createTestQueryClient';

export function renderAppRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>
        <ThemeProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
  return router;
}
