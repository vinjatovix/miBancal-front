import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLocationBedsLookup } from '../../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedsLookup';
import { getBedList } from '../../../src/services/beds.service';
import { getAllLocations } from '../../../src/services/locations.service';
import { useSharedGarden } from '../../../src/shared/hooks/useSharedGarden';
import { ApiError } from '../../../src/shared/errors/ApiError';
import type { PlantInstanceResponse } from '../../../src/types/PlantInstance/PlantInstance';
import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import { buildBed } from '../../fixtures/beds/buildBed';
import { buildLocation } from '../../fixtures/locations/buildLocation';
import {
  createLogHookHarness,
  signInLogUser
} from '../../pages/cultivationLog/cultivationLogHookHarness';

vi.mock('../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn()
}));

vi.mock('../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));

const mockedLocations = vi.mocked(getAllLocations);
const mockedBeds = vi.mocked(getBedList);

const OWN = buildLocation({
  id: 'loc-own',
  name: 'Mi huerto',
  permission: LOCATION_PERMISSIONS.owner
});
const SHARED_1 = buildLocation({
  id: 'loc-shared-1',
  name: 'Huerto de Lucía',
  permission: LOCATION_PERMISSIONS.editor
});
const SHARED_2 = buildLocation({
  id: 'loc-shared-2',
  name: 'Huerto de Carlos',
  permission: LOCATION_PERMISSIONS.editor
});

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
});

describe('useSharedGarden', () => {
  it('reports loading initially', () => {
    mockedLocations.mockReturnValue(new Promise(() => {}));
    const { wrapper } = createLogHookHarness();

    const { result } = renderHook(() => useSharedGarden(), { wrapper });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.beds).toEqual([]);
    expect(result.current.locationsById.size).toBe(0);
    expect(result.current.error).toBeNull();
  });

  it('makes no bed requests when there are no shared locations', async () => {
    mockedLocations.mockResolvedValue([OWN]);
    const { wrapper } = createLogHookHarness();

    const { result } = renderHook(() => useSharedGarden(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.beds).toEqual([]);
    expect(result.current.locationsById.size).toBe(0);
    expect(mockedBeds).not.toHaveBeenCalled();
  });

  it('reads shared locations and their active beds', async () => {
    mockedLocations.mockResolvedValue([OWN, SHARED_1]);
    const activeBed = buildBed({
      id: 'b-1',
      locationId: SHARED_1.id,
      name: 'Bancal A',
      permission: LOCATION_PERMISSIONS.editor
    });
    const deletedBed = buildBed({
      id: 'b-deleted',
      locationId: SHARED_1.id,
      deleted: true
    });
    mockedBeds.mockResolvedValue([activeBed, deletedBed]);
    const { wrapper } = createLogHookHarness();

    const { result } = renderHook(() => useSharedGarden(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.locationsById.get(SHARED_1.id)).toEqual(SHARED_1);
    expect(result.current.beds).toEqual([activeBed]);
    expect(mockedBeds).toHaveBeenCalledWith({
      locationId: SHARED_1.id,
      include: 'location,plantInstances'
    });
  });

  it('isolates failures of one shared location and retries only the failed ones', async () => {
    mockedLocations.mockResolvedValue([SHARED_1, SHARED_2]);
    const bed1 = buildBed({
      id: 'b-1',
      locationId: SHARED_1.id,
      permission: LOCATION_PERMISSIONS.editor
    });
    const error2 = new ApiError('Location 2 error', 500);

    mockedBeds.mockImplementation((req) => {
      if (req?.locationId === SHARED_1.id) return Promise.resolve([bed1]);
      return Promise.reject(error2);
    });

    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useSharedGarden(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.beds).toEqual([bed1]);
    expect(result.current.error).toBe(error2);

    mockedBeds.mockClear();
    mockedLocations.mockClear();
    const bed2 = buildBed({
      id: 'b-2',
      locationId: SHARED_2.id,
      permission: LOCATION_PERMISSIONS.editor
    });
    mockedBeds.mockResolvedValueOnce([bed2]);

    result.current.retry();

    await waitFor(() => expect(result.current.error).toBeNull());
    expect(result.current.beds).toEqual([bed1, bed2]);
    expect(mockedLocations).not.toHaveBeenCalled();
    expect(mockedBeds).toHaveBeenCalledExactlyOnceWith({
      locationId: SHARED_2.id,
      include: 'location,plantInstances'
    });
  });

  it('retries the locations when they are what failed', async () => {
    mockedLocations.mockRejectedValueOnce(new ApiError('Locations error', 500));
    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useSharedGarden(), { wrapper });
    await waitFor(() => expect(result.current.error).not.toBeNull());
    mockedLocations.mockResolvedValue([OWN]);

    result.current.retry();

    await waitFor(() => expect(result.current.error).toBeNull());
    expect(mockedLocations).toHaveBeenCalledTimes(2);
  });

  it('keeps the same garden between renders while nothing changes', async () => {
    mockedLocations.mockResolvedValue([SHARED_1]);
    mockedBeds.mockResolvedValue([buildBed({ locationId: SHARED_1.id })]);
    const { wrapper } = createLogHookHarness();
    const { result, rerender } = renderHook(() => useSharedGarden(), {
      wrapper
    });
    await waitFor(() => expect(result.current.beds).toHaveLength(1));
    const garden = result.current;

    rerender();

    expect(result.current).toBe(garden);
  });

  it('coexists with useLocationBedsLookup in the same QueryClient without losing crops', async () => {
    mockedLocations.mockResolvedValue([SHARED_1]);
    const crop: PlantInstanceResponse = {
      id: 'c-1',
      userId: 'user-1',
      bedId: 'b-1',
      plantId: 'p-1',
      growthStatus: 'growing',
      instanceStatus: 'active',
      sownAt: '2026-05-01',
      metadata: {
        createdAt: new Date('2026-05-01T00:00:00.000Z'),
        createdBy: 'user-1',
        updatedAt: new Date('2026-05-01T00:00:00.000Z'),
        updatedBy: 'user-1'
      },
      version: 1
    };
    const bedWithCrops = buildBed({
      id: 'b-1',
      locationId: SHARED_1.id,
      plantInstances: [crop]
    });
    const bedWithoutCrops = buildBed({
      id: 'b-1',
      locationId: SHARED_1.id
    });

    mockedBeds.mockImplementation((req) => {
      if (req?.include === 'location,plantInstances') {
        return Promise.resolve([bedWithCrops]);
      }
      return Promise.resolve([bedWithoutCrops]);
    });

    const harness = createLogHookHarness();

    const sharedHook = renderHook(() => useSharedGarden(), {
      wrapper: harness.wrapper
    });
    const lookupHook = renderHook(
      () => useLocationBedsLookup(SHARED_1.id, []),
      { wrapper: harness.wrapper }
    );

    await waitFor(() =>
      expect(sharedHook.result.current.isLoading).toBe(false)
    );
    await waitFor(() =>
      expect(lookupHook.result.current.isLoading).toBe(false)
    );

    expect(sharedHook.result.current.beds[0]?.plantInstances).toEqual([crop]);
    expect(lookupHook.result.current.beds[0]?.id).toBe('b-1');
  });
});
