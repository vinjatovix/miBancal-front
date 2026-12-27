import { render } from '@testing-library/react';
import {
  createMemoryRouter,
  MemoryRouter,
  Route,
  RouterProvider,
  Routes,
  type InitialEntry,
  type RouteObject
} from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTestQueryClient } from './createTestQueryClient';
import { AuthProvider } from '../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../src/shared/auth/session';
import { ThemeProvider } from '../../src/shared/theme';
import { ToastProvider } from '../../src/shared/toast/ToastContext';
import { toastStore } from '../../src/shared/toast/toastStore';

export function renderWithProviders(
  ui: React.ReactNode,
  options?: {
    route?: InitialEntry;
    path?: string;
    queryClient?: QueryClient;
    initialToken?: string;
    exits?: readonly RouteObject[];
  }
) {
  toastStore.clearToasts();

  if (options?.initialToken) {
    setStoredToken(options.initialToken);
  }

  const queryClient = options?.queryClient ?? createTestQueryClient();

  const route = options?.route ?? '/';
  const path = options?.path ?? '*';
  const router = options?.exits
    ? createMemoryRouter([{ path, element: ui }, ...options.exits], {
        initialEntries: [route]
      })
    : null;

  return {
    queryClient,
    router,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>
              {router ? (
                <RouterProvider router={router} />
              ) : (
                <MemoryRouter initialEntries={[route]}>
                  <Routes>
                    <Route path={path} element={ui} />
                  </Routes>
                </MemoryRouter>
              )}
            </ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    )
  };
}
