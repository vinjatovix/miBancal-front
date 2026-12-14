import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSeedLotPlantNames } from '../../../../src/pages/seeds/hooks/useSeedLotPlantNames';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import type { PlantLayoutInfo } from '../../../../src/types/Plants/PlantLayoutInfo';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn()
}));

const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);

const PLANT_ID_A = '5f0c3a8e-1b2d-4e6f-8a9b-0c1d2e3f4a5b';
const PLANT_ID_B = '6f1c2d3e-4b5a-4968-8776-5a4b3c2d1e0f';

function buildPlantLayoutInfo(id: string, name: string): PlantLayoutInfo {
  return {
    id,
    identity: {
      name: { primary: name }
    },
    traits: {}
  };
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  };
}

describe('useSeedLotPlantNames', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredToken();
    setStoredToken(VALID_TEST_TOKEN);
  });

  it('does not call getPlantsByIds when plantIds is empty', () => {
    const queryClient = createTestQueryClient();

    const { result } = renderHook(() => useSeedLotPlantNames([]), {
      wrapper: createWrapper(queryClient)
    });

    expect(mockedGetPlantsByIds).not.toHaveBeenCalled();
    expect(result.current.plantNames.size).toBe(0);
  });

  it('makes a single batch call to getPlantsByIds with deduplicated ids', async () => {
    const queryClient = createTestQueryClient();
    const plantA = buildPlantLayoutInfo(PLANT_ID_A, 'Tomate');
    const plantB = buildPlantLayoutInfo(PLANT_ID_B, 'Lechuga');
    const plantsMap = new Map([
      [PLANT_ID_A, plantA],
      [PLANT_ID_B, plantB]
    ]);
    mockedGetPlantsByIds.mockResolvedValue(plantsMap);

    const { result } = renderHook(
      () => useSeedLotPlantNames([PLANT_ID_A, PLANT_ID_B, PLANT_ID_A]),
      { wrapper: createWrapper(queryClient) }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockedGetPlantsByIds).toHaveBeenCalledTimes(1);
    const calledIds = mockedGetPlantsByIds.mock.calls[0]?.[0];
    expect(calledIds).toEqual([PLANT_ID_A, PLANT_ID_B]);
    expect(result.current.plantNames.get(PLANT_ID_A)).toBe('Tomate');
    expect(result.current.plantNames.get(PLANT_ID_B)).toBe('Lechuga');
  });
});
