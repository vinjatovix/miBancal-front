import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLocationBedsLookup } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedsLookup';
import { getBedList } from '../../../../../src/services/beds.service';
import { useAuth } from '../../../../../src/shared/auth/useAuth';
import type { Bed } from '../../../../../src/types/Bed/Bed';
import { buildBed } from '../../../../fixtures/beds/buildBed';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: vi.fn(() => ({ user: { id: 'user-1' } }))
}));

vi.mock('../../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));

const mockedGetBedList = vi.mocked(getBedList);
const mockedUseAuth = vi.mocked(useAuth);

function renderLookup(
  locationId: string,
  layoutBeds: readonly { readonly id: string; readonly name: string }[] = [],
  active = true
) {
  const queryClient = createTestQueryClient();
  return renderHook(
    () => useLocationBedsLookup(locationId, layoutBeds, active),
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    }
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedUseAuth.mockReturnValue({
    user: { id: 'user-1' }
  } as ReturnType<typeof useAuth>);
});

describe('useLocationBedsLookup', () => {
  it('returns layout beds with default outdoor environment while loading', () => {
    mockedGetBedList.mockReturnValue(new Promise(() => {}));

    const { result } = renderLookup('loc-1', [
      { id: 'bed-1', name: 'Bancal A' }
    ]);

    expect(result.current.beds).toEqual([
      { id: 'bed-1', name: 'Bancal A', environment: 'outdoor' }
    ]);
    expect(result.current.bedsById.get('bed-1')).toEqual({
      id: 'bed-1',
      name: 'Bancal A',
      environment: 'outdoor'
    });
  });

  it('updates lookup with bed list data including specific environments', async () => {
    const beds: readonly Bed[] = [
      buildBed({
        id: 'bed-1',
        name: 'Bancal Exterior',
        environment: 'outdoor'
      }),
      buildBed({
        id: 'bed-2',
        name: 'Invernadero Este',
        environment: 'greenhouse'
      }),
      buildBed({
        id: 'bed-3',
        name: 'Bancal Interior',
        environment: 'indoor'
      }),
      buildBed({
        id: 'bed-4',
        name: 'Bancal Sin Entorno Declarado',
        environment: null
      })
    ];
    mockedGetBedList.mockResolvedValue(beds);

    const { result } = renderLookup('loc-1');

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.bedsById.get('bed-1')?.environment).toBe('outdoor');
    expect(result.current.bedsById.get('bed-2')?.environment).toBe(
      'greenhouse'
    );
    expect(result.current.bedsById.get('bed-3')?.environment).toBe('indoor');
    expect(result.current.bedsById.get('bed-4')?.environment).toBe('outdoor');
  });

  it('requests the location beds with their location, as the beds page caches them under the same key', async () => {
    mockedGetBedList.mockResolvedValue([]);

    renderLookup('loc-42');

    await waitFor(() =>
      expect(mockedGetBedList).toHaveBeenCalledWith({
        locationId: 'loc-42',
        include: 'location'
      })
    );
  });

  it('does not query the bed list while the outlook is not shown', () => {
    mockedGetBedList.mockResolvedValue([]);

    renderLookup('loc-1', [{ id: 'bed-1', name: 'Bancal A' }], false);

    expect(mockedGetBedList).not.toHaveBeenCalled();
  });

  it('does not trigger API query when user is not authenticated', () => {
    mockedUseAuth.mockReturnValue({ user: null } as ReturnType<typeof useAuth>);

    renderLookup('loc-1', [{ id: 'bed-1', name: 'Bancal A' }]);

    expect(mockedGetBedList).not.toHaveBeenCalled();
  });
});
