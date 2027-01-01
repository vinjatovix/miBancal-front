import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import { getBedList } from '../../../../src/services/beds.service';
import { getCropHistory } from '../../../../src/services/cropHistory.service';
import { getAllLocations } from '../../../../src/services/locations.service';
import { getPlantSummariesByIds } from '../../../../src/services/plants.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { LOCATION_PERMISSIONS } from '../../../../src/types/Location/Location';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import {
  createLogHookHarness,
  signInLogUser
} from '../cultivationLogHookHarness';

vi.mock('../../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn()
}));
vi.mock('../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));
vi.mock('../../../../src/services/cropHistory.service', () => ({
  getCropHistory: vi.fn()
}));
vi.mock('../../../../src/services/plants.service', () => ({
  getPlantSummariesByIds: vi.fn()
}));

const mockedLocations = vi.mocked(getAllLocations);
const mockedBeds = vi.mocked(getBedList);
const mockedHistory = vi.mocked(getCropHistory);
const mockedPlants = vi.mocked(getPlantSummariesByIds);

const OWN_BED = buildBed({ id: 'b-own', name: 'Bancal Propio' });
const SHARED_LOC = buildLocation({
  id: 'loc-shared',
  name: 'Huerto Ajeno',
  permission: LOCATION_PERMISSIONS.editor
});

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  mockedHistory.mockResolvedValue([]);
  mockedPlants.mockResolvedValue(new Map());
});

describe('useLogGarden (shared integration)', () => {
  it('reads both owned and shared crop history and isolates shared failure', async () => {
    mockedLocations.mockResolvedValue([SHARED_LOC]);
    const sharedError = new ApiError('Error shared', 500);
    mockedBeds.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id) return Promise.reject(sharedError);
      return Promise.resolve([OWN_BED]);
    });

    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(
      () =>
        useLogGarden({
          speciesIds: [],
          ownCropIds: [],
          sharedCropIds: [],
          isAwaitingEntries: false
        }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.bedsById.has('b-own')).toBe(true);
    expect(result.current.sharedError).toBe(sharedError);
  });

  it('reports hasNoBeds false while shared garden is loading or failing, even without owned beds', async () => {
    mockedLocations.mockReturnValue(new Promise(() => {}));
    mockedBeds.mockResolvedValue([]);

    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(
      () =>
        useLogGarden({
          speciesIds: [],
          ownCropIds: [],
          sharedCropIds: [],
          isAwaitingEntries: false
        }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.hasNoBeds).toBe(false);
  });

  it('reports hasNoBeds true only when both owned and shared beds resolved successfully and are empty', async () => {
    mockedLocations.mockResolvedValue([]);
    mockedBeds.mockResolvedValue([]);

    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(
      () =>
        useLogGarden({
          speciesIds: [],
          ownCropIds: [],
          sharedCropIds: [],
          isAwaitingEntries: false
        }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.status).toBe('success'));
    await waitFor(() => expect(result.current.hasNoBeds).toBe(true));
  });
});
