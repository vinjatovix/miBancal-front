import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import { getBedList } from '../../../../src/services/beds.service';
import { getPlantSummariesByIds } from '../../../../src/services/plants.service';
import { LOG_TOMATO_ID } from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { LOG_PLANTS } from '../../../fixtures/cultivationLog/buildLogGarden';
import {
  createLogHookHarness,
  signInLogUser
} from '../cultivationLogHookHarness';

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

const NEEDS = {
  speciesIds: [LOG_TOMATO_ID],
  ownCropIds: [],
  sharedCropIds: [],
  isAwaitingEntries: false
};

function deferredPlants() {
  let resolve: (plants: typeof LOG_PLANTS) => void = () => undefined;
  const promise = new Promise<typeof LOG_PLANTS>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
});

describe('useLogGarden with a recorded species', () => {
  it('waits for its plant after the beds fail', async () => {
    const plants = deferredPlants();
    vi.mocked(getBedList).mockRejectedValue(new Error('boom'));
    vi.mocked(getPlantSummariesByIds).mockReturnValue(plants.promise);

    const { result } = renderHook(() => useLogGarden(NEEDS), {
      wrapper: createLogHookHarness().wrapper
    });

    await waitFor(() =>
      expect(result.current.status).toBe(LOG_GARDEN_STATUSES.error)
    );
    await waitFor(() =>
      expect(getPlantSummariesByIds).toHaveBeenCalledWith([LOG_TOMATO_ID])
    );
    expect(result.current.arePlantsLoading).toBe(true);

    plants.resolve(LOG_PLANTS);

    await waitFor(() => expect(result.current.arePlantsLoading).toBe(false));
    expect(result.current.plantsById.has(LOG_TOMATO_ID)).toBe(true);
  });
});
