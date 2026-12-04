import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLocationBedCrops } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedCrops';
import { getAllPlantInstancesByBed } from '../../../../../src/services/plantInstances.service';
import { getPlantById } from '../../../../../src/services/plants.service';
import { plantInstanceKeys } from '../../../../../src/shared/reactQuery/plantInstanceKeys';
import { buildPlantInstance } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildPlant } from '../../../../fixtures/plants/buildPlant';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } })
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  getAllPlantInstancesByBed: vi.fn()
}));

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn()
}));

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';

const mockedGetAll = vi.mocked(getAllPlantInstancesByBed);
const mockedGetPlant = vi.mocked(getPlantById);

function buildInstances(count: number, instanceStatus: 'active' | 'removed') {
  return Array.from({ length: count }, (_, index) =>
    buildPlantInstance({
      id: `${instanceStatus}-${index}`,
      bedId: BED_ID,
      instanceStatus
    })
  );
}

function renderBedCrops() {
  const queryClient = createTestQueryClient();
  const view = renderHook(() => useLocationBedCrops([BED_ID]), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  });
  return { ...view, queryClient };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetPlant.mockResolvedValue(buildPlant());
});

describe('useLocationBedCrops', () => {
  it('shows every active crop of the bed beyond one page of 100', async () => {
    mockedGetAll.mockResolvedValue({
      data: [...buildInstances(250, 'active'), ...buildInstances(3, 'removed')]
    });

    const { result } = renderBedCrops();

    await waitFor(() => {
      expect(result.current.cropsByBed.get(BED_ID)).toHaveLength(250);
    });
    expect(mockedGetAll).toHaveBeenCalledWith(BED_ID);
    expect(
      result.current.cropsByBed.get(BED_ID)?.map((crop) => crop.id)
    ).not.toContain('removed-0');
  });

  it('reloads the crops when the bed is invalidated after a save', async () => {
    mockedGetAll
      .mockResolvedValueOnce({ data: buildInstances(1, 'active') })
      .mockResolvedValue({ data: buildInstances(2, 'active') });
    const { result, queryClient } = renderBedCrops();
    await waitFor(() => {
      expect(result.current.cropsByBed.get(BED_ID)).toHaveLength(1);
    });

    await act(async () => {
      await queryClient.invalidateQueries({
        queryKey: plantInstanceKeys.byBed('user-1', BED_ID)
      });
    });

    await waitFor(() => {
      expect(result.current.cropsByBed.get(BED_ID)).toHaveLength(2);
    });
    expect(mockedGetAll).toHaveBeenCalledTimes(2);
  });
});
