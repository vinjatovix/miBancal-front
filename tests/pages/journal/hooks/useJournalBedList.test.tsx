import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import { useJournalBedList } from '../../../../src/pages/journal/hooks/useJournalBedList';
import { getBedList } from '../../../../src/services/beds.service';
import { getCropHistory } from '../../../../src/services/cropHistory.service';
import { getPlantSummariesByIds } from '../../../../src/services/plants.service';
import { bedKeys } from '../../../../src/shared/reactQuery/bedKeys';
import { buildLogBed } from '../../../fixtures/cultivationLog/buildLogGarden';
import {
  createLogHookHarness,
  LOG_USER_ID,
  signInLogUser
} from '../../cultivationLog/cultivationLogHookHarness';

vi.mock('../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));
vi.mock('../../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn().mockResolvedValue([])
}));
vi.mock('../../../../src/services/cropHistory.service', () => ({
  getCropHistory: vi.fn()
}));
vi.mock('../../../../src/services/plants.service', () => ({
  getPlantSummariesByIds: vi.fn()
}));

const mocks = {
  getBedList: vi.mocked(getBedList),
  getCropHistory: vi.mocked(getCropHistory),
  getPlantSummariesByIds: vi.mocked(getPlantSummariesByIds)
};

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  mocks.getCropHistory.mockResolvedValue([]);
  mocks.getPlantSummariesByIds.mockResolvedValue(new Map());
});

describe('useJournalBedList', () => {
  it('is pending while the beds load and then succeeds', async () => {
    const bed = buildLogBed();
    mocks.getBedList.mockResolvedValue([bed]);
    const { wrapper } = createLogHookHarness();

    const { result } = renderHook(() => useJournalBedList(), { wrapper });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([bed]);
    expect(mocks.getBedList).toHaveBeenCalledWith({
      include: 'location,plantInstances'
    });
  });

  it('exposes the error of the beds', async () => {
    mocks.getBedList.mockRejectedValue(new Error('boom'));
    const { wrapper } = createLogHookHarness();

    const { result } = renderHook(() => useJournalBedList(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toEqual(new Error('boom'));
  });

  it('shares the beds of the cultivation log without a second request', async () => {
    mocks.getBedList.mockResolvedValue([buildLogBed()]);
    const harness = createLogHookHarness();

    const { result } = renderHook(
      () => ({
        bedList: useJournalBedList(),
        garden: useLogGarden({
          speciesIds: [],
          ownCropIds: [],
          sharedCropIds: [],
          isAwaitingEntries: false
        })
      }),
      { wrapper: harness.wrapper }
    );

    await waitFor(() => expect(result.current.bedList.isSuccess).toBe(true));
    expect(result.current.garden.status).toBe('success');
    expect(mocks.getBedList).toHaveBeenCalledTimes(1);
    expect(
      harness.queryClient.getQueryData(bedKeys.withCrops(LOG_USER_ID))
    ).toEqual(result.current.bedList.data);
  });
});
