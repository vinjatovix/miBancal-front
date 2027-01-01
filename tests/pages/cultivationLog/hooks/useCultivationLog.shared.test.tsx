import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCultivationLog } from '../../../../src/pages/cultivationLog/hooks/useCultivationLog';
import { getBedList } from '../../../../src/services/beds.service';
import { getCropHistory } from '../../../../src/services/cropHistory.service';
import { CROP_HISTORY_KINDS } from '../../../../src/services/cropHistoryListQuery';
import { getCultivationLogPage } from '../../../../src/services/cultivationLog.service';
import { getAllLocations } from '../../../../src/services/locations.service';
import { getPlantSummariesByIds } from '../../../../src/services/plants.service';
import { LOCATION_PERMISSIONS } from '../../../../src/types/Location/Location';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildPruningEntry } from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildCultivationLogPage } from '../../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  createLogHookHarness,
  signInLogUser
} from '../cultivationLogHookHarness';

vi.mock('../../../../src/services/cultivationLog.service', () => ({
  getCultivationLogPage: vi.fn()
}));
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

const mockedLog = vi.mocked(getCultivationLogPage);
const mockedLocations = vi.mocked(getAllLocations);
const mockedBeds = vi.mocked(getBedList);
const mockedHistory = vi.mocked(getCropHistory);

const OWN_LOC = buildLocation({
  id: 'loc-own',
  name: 'Mi Huerto',
  permission: LOCATION_PERMISSIONS.owner
});
const SHARED_LOC = buildLocation({
  id: 'loc-shared',
  name: 'Huerto Compartido',
  permission: LOCATION_PERMISSIONS.editor
});

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  mockedLog.mockResolvedValue(buildCultivationLogPage([]));
  mockedBeds.mockResolvedValue([]);
  mockedHistory.mockResolvedValue([]);
  vi.mocked(getPlantSummariesByIds).mockResolvedValue(new Map());
});

describe('useCultivationLog (shared requests)', () => {
  it('requests /locations once and requests beds only for shared locations', async () => {
    mockedLocations.mockResolvedValue([OWN_LOC, SHARED_LOC]);

    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useCultivationLog({}), { wrapper });

    await waitFor(() => expect(result.current.garden.status).toBe('success'));

    expect(mockedLocations).toHaveBeenCalledTimes(1);
    expect(mockedBeds).toHaveBeenCalledWith({
      locationId: SHARED_LOC.id,
      include: 'location,plantInstances'
    });
    expect(mockedBeds).not.toHaveBeenCalledWith(
      expect.objectContaining({ locationId: OWN_LOC.id })
    );
  });

  it.each([
    ['own', LOCATION_PERMISSIONS.owner, 'b-own'],
    ['shared', LOCATION_PERMISSIONS.editor, 'b-shared']
  ])(
    'looks for a missing %s crop only among the beds of its side',
    async (_side, permission, bedId) => {
      mockedLocations.mockResolvedValue([SHARED_LOC]);
      mockedBeds.mockImplementation((request) =>
        Promise.resolve([
          buildBed({ id: request?.locationId ? 'b-shared' : 'b-own' })
        ])
      );
      mockedLog.mockResolvedValue(
        buildCultivationLogPage([
          buildPruningEntry({
            permission,
            bedId,
            scope: 'instance',
            plantInstanceId: 'crop-gone'
          })
        ])
      );

      const { wrapper } = createLogHookHarness();
      const { result } = renderHook(() => useCultivationLog({}), { wrapper });

      await waitFor(() => expect(result.current.views).toHaveLength(1));
      await waitFor(() =>
        expect(result.current.garden.isHistoryLoading).toBe(false)
      );
      const discardedReads = mockedHistory.mock.calls.filter(
        ([, kind]) => kind === CROP_HISTORY_KINDS.discarded
      );
      expect(discardedReads).toEqual([[[bedId], CROP_HISTORY_KINDS.discarded]]);
    }
  );
});
