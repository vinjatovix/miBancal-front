import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useLogGarden,
  type LogGardenNeeds
} from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import { getBedList } from '../../../../src/services/beds.service';
import { getCropHistory } from '../../../../src/services/cropHistory.service';
import { getPlantSummariesByIds } from '../../../../src/services/plants.service';
import { bedKeys } from '../../../../src/shared/reactQuery/bedKeys';
import {
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_DELETED_BED_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  LOG_PLANTS
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';
import {
  createLogHookHarness,
  LOG_USER_ID,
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

const mocks = {
  getBedList: vi.mocked(getBedList),
  getCropHistory: vi.mocked(getCropHistory),
  getPlantSummariesByIds: vi.mocked(getPlantSummariesByIds)
};

const NO_NEEDS: LogGardenNeeds = {
  speciesIds: [],
  ownCropIds: [],
  sharedCropIds: [],
  isAwaitingEntries: false
};

function renderGarden(needs: LogGardenNeeds = NO_NEEDS) {
  const harness = createLogHookHarness();
  const view = renderHook((current: LogGardenNeeds) => useLogGarden(current), {
    wrapper: harness.wrapper,
    initialProps: needs
  });
  return { ...view, ...harness };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  mocks.getBedList.mockResolvedValue([buildLogBed()]);
  mocks.getCropHistory.mockImplementation((_bedIds, kind) =>
    Promise.resolve(kind === 'kept' ? [buildCropHistoryEntry()] : [])
  );
  mocks.getPlantSummariesByIds.mockResolvedValue(LOG_PLANTS);
});

describe('useLogGarden', () => {
  it('loads the beds, the retired crops and the plants', async () => {
    const { result, queryClient } = renderGarden();

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.arePlantsLoading).toBe(false));

    expect(result.current.status).toBe('success');
    expect(result.current.activeGroups.map((group) => group.plantName)).toEqual(
      ['Tomate']
    );
    expect(
      result.current.retiredGroups.map((group) => group.plantName)
    ).toEqual(['Judía']);
    expect(queryClient.getQueryData(bedKeys.withCrops(LOG_USER_ID))).toEqual([
      buildLogBed()
    ]);
    expect(mocks.getBedList).toHaveBeenCalledWith({
      include: 'location,plantInstances'
    });
  });

  it('reports a failure of the beds apart from having none', async () => {
    mocks.getBedList.mockRejectedValue(new Error('boom'));

    const { result } = renderGarden();

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.beds).toEqual([]);
    expect(result.current.bedsError).toBeInstanceOf(Error);
  });

  it('asks for no history without beds', async () => {
    mocks.getBedList.mockResolvedValue([]);

    const { result } = renderGarden();

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.isHistoryLoading).toBe(false);
    expect(mocks.getCropHistory).not.toHaveBeenCalled();
  });

  it('asks for the discarded crops only when an entry names an unknown one', async () => {
    const known = renderGarden({ ...NO_NEEDS, ownCropIds: [LOG_CROP_ID] });
    await waitFor(() =>
      expect(known.result.current.arePlantsLoading).toBe(false)
    );
    expect(mocks.getCropHistory.mock.calls.map(([, kind]) => kind)).toEqual([
      'kept'
    ]);
    known.unmount();
    mocks.getCropHistory.mockClear();

    const unknown = renderGarden({ ...NO_NEEDS, ownCropIds: ['thinned'] });

    await waitFor(() =>
      expect(unknown.result.current.arePlantsLoading).toBe(false)
    );
    expect(mocks.getCropHistory.mock.calls.map(([, kind]) => kind)).toEqual([
      'kept',
      'discarded'
    ]);
  });

  it('asks for the plants once, after the history and the first page', async () => {
    const history = deferred<ReturnType<typeof buildCropHistoryEntry>[]>();
    mocks.getCropHistory.mockReturnValue(history.promise);

    const { result, rerender } = renderGarden({
      speciesIds: [LOG_BEAN_ID],
      ownCropIds: [],
      sharedCropIds: [],
      isAwaitingEntries: true
    });

    await waitFor(() => expect(result.current.status).toBe('success'));
    history.resolve([buildCropHistoryEntry()]);
    await waitFor(() => expect(result.current.isHistoryLoading).toBe(false));
    expect(mocks.getPlantSummariesByIds).not.toHaveBeenCalled();

    rerender({
      speciesIds: [LOG_BEAN_ID],
      ownCropIds: [],
      sharedCropIds: [],
      isAwaitingEntries: false
    });

    await waitFor(() => expect(result.current.arePlantsLoading).toBe(false));
    expect(mocks.getPlantSummariesByIds).toHaveBeenCalledTimes(1);
    expect(mocks.getPlantSummariesByIds).toHaveBeenCalledWith([
      LOG_BEAN_ID,
      LOG_TOMATO_ID
    ]);
  });

  it('keeps the active crops when the history fails and retries it', async () => {
    mocks.getCropHistory.mockRejectedValue(new Error('boom'));

    const { result } = renderGarden();

    await waitFor(() =>
      expect(result.current.historyError).toBeInstanceOf(Error)
    );
    expect(result.current.cropsById.has(LOG_CROP_ID)).toBe(true);

    mocks.getCropHistory.mockResolvedValue([buildCropHistoryEntry()]);
    result.current.retryHistory();

    await waitFor(() =>
      expect(result.current.cropsById.has(LOG_RETIRED_CROP_ID)).toBe(true)
    );
    expect(result.current.historyError).toBeNull();
  });

  it('keeps the sowing day when the plants fail and retries them', async () => {
    mocks.getPlantSummariesByIds.mockRejectedValue(new Error('boom'));

    const { result } = renderGarden();

    await waitFor(() =>
      expect(result.current.plantsError).toBeInstanceOf(Error)
    );
    expect(result.current.cropsById.get(LOG_CROP_ID)).toMatchObject({
      sownAt: '2026-04-03',
      plantName: undefined
    });

    mocks.getPlantSummariesByIds.mockResolvedValue(LOG_PLANTS);
    result.current.retryPlants();

    await waitFor(() =>
      expect(result.current.cropsById.get(LOG_CROP_ID)?.plantName).toBe(
        'Tomate'
      )
    );
  });

  it('keeps the names it has while new species load', async () => {
    const { result, rerender } = renderGarden();
    await waitFor(() => expect(result.current.arePlantsLoading).toBe(false));
    const morePlants = deferred<typeof LOG_PLANTS>();
    mocks.getPlantSummariesByIds.mockReturnValue(morePlants.promise);

    rerender({ ...NO_NEEDS, speciesIds: ['new-plant'] });

    await waitFor(() => expect(result.current.arePlantsLoading).toBe(true));
    expect(result.current.plantsById.get(LOG_TOMATO_ID)).toBeDefined();
    morePlants.resolve(LOG_PLANTS);
    await waitFor(() => expect(result.current.arePlantsLoading).toBe(false));
  });

  it('retries the discarded crops when an entry names an unknown one', async () => {
    mocks.getCropHistory.mockImplementation((_bedIds, kind) =>
      kind === 'kept' ? Promise.resolve([]) : Promise.reject(new Error('boom'))
    );
    const { result } = renderGarden({ ...NO_NEEDS, ownCropIds: ['thinned'] });
    await waitFor(() =>
      expect(result.current.historyError).toBeInstanceOf(Error)
    );

    mocks.getCropHistory.mockResolvedValue([
      buildCropHistoryEntry({ endReason: 'thinned' })
    ]);
    result.current.retryHistory();

    await waitFor(() => expect(result.current.historyError).toBeNull());
    expect(mocks.getCropHistory.mock.calls.map(([, kind]) => kind)).toEqual([
      'kept',
      'discarded',
      'kept',
      'discarded'
    ]);
  });

  it('uses the history key of the active beds', async () => {
    mocks.getBedList.mockResolvedValue([
      buildLogBed(),
      buildLogBed({ id: LOG_DELETED_BED_ID, deleted: true })
    ]);
    const { result } = renderGarden();

    await waitFor(() => expect(result.current.isHistoryLoading).toBe(false));
    expect(mocks.getCropHistory).toHaveBeenCalledWith([LOG_BED_ID], 'kept');
  });
});
