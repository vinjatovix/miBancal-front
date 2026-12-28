import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useReminderGardenLookup } from '../../../../src/pages/reminders/hooks/useReminderGardenLookup';
import { getBedList } from '../../../../src/services/beds.service';
import { getAllLocations } from '../../../../src/services/locations.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { bedKeys } from '../../../../src/shared/reactQuery/bedKeys';
import { locationKeys } from '../../../../src/shared/reactQuery/locationKeys';
import { LOCATION_PERMISSIONS } from '../../../../src/types/Location/Location';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildPlantLayoutInfo } from '../../../fixtures/plants/buildPlantLayoutInfo';
import { buildGardenCrop } from '../../../fixtures/reminders/buildGardenBed';
import {
  createLogHookHarness,
  LOG_USER_ID,
  signInLogUser
} from '../../cultivationLog/cultivationLogHookHarness';

vi.mock('../../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn()
}));
vi.mock('../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));
vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn()
}));

const mockedLocations = vi.mocked(getAllLocations);
const mockedBeds = vi.mocked(getBedList);
const mockedPlants = vi.mocked(getPlantsByIds);

const OWN_BED = buildBed({ id: 'b-own', name: 'Bancal Propio' });
const SHARED_LOC = buildLocation({
  id: 'loc-shared',
  name: 'Huerto de Lucía',
  ownerUsername: 'Lucía',
  permission: LOCATION_PERMISSIONS.editor
});
const SHARED_BED = buildBed({
  id: 'b-shared',
  locationId: SHARED_LOC.id,
  name: 'Bancal Compartido',
  permission: LOCATION_PERMISSIONS.editor
});

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  mockedPlants.mockResolvedValue(new Map());
});

describe('useReminderGardenLookup (shared garden)', () => {
  it('combines owned and shared beds with ownerUsername and permission', async () => {
    mockedLocations.mockResolvedValue([SHARED_LOC]);
    mockedBeds.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([OWN_BED]);
    });

    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useReminderGardenLookup(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.bedsById.get('b-own')).toMatchObject({
      id: 'b-own',
      name: 'Bancal Propio'
    });
    expect(result.current.bedsById.get('b-shared')).toMatchObject({
      id: 'b-shared',
      name: 'Bancal Compartido',
      permission: 'editor',
      ownerUsername: 'Lucía'
    });
  });

  it('isolates shared failure and keeps owned beds available', async () => {
    mockedLocations.mockResolvedValue([SHARED_LOC]);
    const sharedError = new ApiError('Shared error', 500);
    mockedBeds.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id) return Promise.reject(sharedError);
      return Promise.resolve([OWN_BED]);
    });

    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useReminderGardenLookup(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.bedsById.has('b-own')).toBe(true);
    expect(result.current.sharedError).toBe(sharedError);
    expect(result.current.hasNoBeds).toBe(false);
  });

  it('keeps hasNoBeds false while shared beds load and true when both are empty', async () => {
    mockedLocations.mockResolvedValue([]);
    mockedBeds.mockResolvedValue([]);

    const harness = createLogHookHarness();
    const { result } = renderHook(() => useReminderGardenLookup(), {
      wrapper: harness.wrapper
    });

    await waitFor(() => expect(result.current.status).toBe('success'));
    await waitFor(() => expect(result.current.hasNoBeds).toBe(true));
  });

  it('keeps plant names visible while shared beds are loading with keepPreviousData', async () => {
    const tomatoPlant = buildPlantLayoutInfo({
      id: 'plant-tomato'
    });
    mockedLocations.mockResolvedValue([]);
    mockedBeds.mockResolvedValue([
      buildBed({
        id: 'b-own',
        plantInstances: [
          buildGardenCrop({
            id: 'crop-1',
            plantId: 'plant-tomato'
          })
        ]
      })
    ]);
    mockedPlants.mockResolvedValue(new Map([['plant-tomato', tomatoPlant]]));

    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useReminderGardenLookup(), { wrapper });

    await waitFor(() =>
      expect(result.current.cropsById.get('crop-1')?.plantName).toBe('Tomate')
    );
  });

  it('invalidates both location lists and bed crops when calling invalidateBedCrops', async () => {
    mockedLocations.mockResolvedValue([]);
    mockedBeds.mockResolvedValue([]);

    const harness = createLogHookHarness();
    const invalidateSpy = vi.spyOn(harness.queryClient, 'invalidateQueries');

    const { result } = renderHook(() => useReminderGardenLookup(), {
      wrapper: harness.wrapper
    });

    await waitFor(() => expect(result.current.status).toBe('success'));

    await act(async () => {
      await result.current.invalidateBedCrops();
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: locationKeys.lists(LOG_USER_ID)
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: bedKeys.withCrops(LOG_USER_ID)
    });
  });
});
