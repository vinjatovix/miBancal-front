import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type React from 'react';
import { MemoryRouter } from 'react-router-dom';

import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { createTestJwt } from '../../fixtures/auth/authFixtures';
import { createTestQueryClient } from '../../test-utils/createTestQueryClient';

export const LOG_USER_ID = '00000000-0000-4000-8000-000000000001';

export interface LogHookHarness {
  readonly queryClient: QueryClient;
  readonly wrapper: (props: { children: React.ReactNode }) => React.ReactNode;
}

export function signInLogUser(): void {
  clearStoredToken();
  sessionStorage.clear();
  setStoredToken(createTestJwt());
}

export function createLogHookHarness(
  queryClient: QueryClient = createTestQueryClient(),
  route = '/cultivation-log'
): LogHookHarness {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
  return { queryClient, wrapper };
}
