import { QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { routes } from '../../src/app/router';
import { AuthProvider } from '../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../src/shared/auth/session';
import { ThemeProvider } from '../../src/shared/theme';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { buildBed } from '../fixtures/beds/buildBed';
import { createTestQueryClient } from '../test-utils/createTestQueryClient';
import { stubFetchOk } from '../test-utils/stubFetch';

const BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const LOCATION_ID = '7ca85f64-5717-4562-b3fc-2c963f66afa6';

afterEach(() => {
  vi.unstubAllGlobals();
  clearStoredToken();
});

describe('/beds/:id route', () => {
  it('sends a bed with a location to its location layout', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    stubFetchOk(buildBed({ id: BED_ID, locationId: LOCATION_ID }));
    const router = createMemoryRouter(routes, {
      initialEntries: [`/beds/${BED_ID}`]
    });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <ThemeProvider>
            <RouterProvider router={router} />
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/locations/${LOCATION_ID}/layout`
      );
    });
    expect(router.state.location.search).toBe(`?bed=${BED_ID}`);
  });
});
