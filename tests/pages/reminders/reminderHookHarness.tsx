import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type React from 'react';
import { MemoryRouter, type NavigationType } from 'react-router-dom';

import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import { createTestQueryClient } from '../../test-utils/createTestQueryClient';
import LocationProbe from './LocationProbe';

export interface RouterProbe {
  search: string;
  navigationType: NavigationType | undefined;
}

export interface ReminderHookHarness {
  readonly queryClient: QueryClient;
  readonly probe: RouterProbe;
  readonly wrapper: (props: { children: React.ReactNode }) => React.ReactNode;
}

export function createReminderHookHarness(
  route = '/reminders',
  queryClient: QueryClient = createTestQueryClient()
): ReminderHookHarness {
  const probe: RouterProbe = {
    search: '',
    navigationType: undefined
  };
  const recordLocation = (search: string, navigationType: NavigationType) => {
    probe.search = search;
    probe.navigationType = navigationType;
  };
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>
          <LocationProbe onLocation={recordLocation} />
          {children}
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
  return { queryClient, probe, wrapper };
}
