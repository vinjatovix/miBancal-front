import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { AuthProvider } from '../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../src/shared/auth/session';
import { ToastProvider } from '../../src/shared/toast/ToastContext';
import { toastStore } from '../../src/shared/toast/toastStore';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';

export const TEST_USER_ID = '00000000-0000-4000-8000-000000000001';

export function createProvidersWrapper(queryClient: QueryClient) {
  toastStore.clearToasts();
  setStoredToken(VALID_TEST_TOKEN);
  return function ProvidersWrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    );
  };
}
