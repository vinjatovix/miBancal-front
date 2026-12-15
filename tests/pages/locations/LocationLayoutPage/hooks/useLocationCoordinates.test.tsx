import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLocationCoordinates } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationCoordinates';
import { getLocationForEdit } from '../../../../../src/services/locations.service';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../../src/shared/auth/session';
import { VALID_TEST_TOKEN } from '../../../../fixtures/auth/authFixtures';
import {
  buildLocation,
  buildLocationWithoutCoordinates
} from '../../../../fixtures/locations/buildLocation';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/locations.service', () => ({
  getLocationForEdit: vi.fn()
}));

const mockedGetLocationForEdit = vi.mocked(getLocationForEdit);

function renderCoordinates(id: string) {
  const queryClient = createTestQueryClient();
  return renderHook(() => useLocationCoordinates(id), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    )
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  clearStoredToken();
  setStoredToken(VALID_TEST_TOKEN);
});

describe('useLocationCoordinates', () => {
  it('devuelve las coordenadas cuando ambas están presentes', async () => {
    const location = buildLocation({
      id: 'loc-1',
      latitude: 37.39,
      longitude: -5.99
    });
    mockedGetLocationForEdit.mockResolvedValue({ location, etag: '"1"' });

    const { result } = renderCoordinates('loc-1');

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.coordinates).toEqual({
      latitude: 37.39,
      longitude: -5.99
    });
  });

  it('devuelve null cuando falta alguna coordenada', async () => {
    const location = {
      ...buildLocationWithoutCoordinates({ id: 'loc-2' }),
      longitude: -5.99
    };
    mockedGetLocationForEdit.mockResolvedValue({ location, etag: '"1"' });

    const { result } = renderCoordinates('loc-2');

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.coordinates).toBeNull();
  });
});
