import { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CultivationLogEntry } from '../../../../src/types/CultivationLog/CultivationLogEntry';
import { useCultivationLogMutations } from '../../../../src/pages/cultivationLog/hooks/useCultivationLogMutations';
import {
  deleteCultivationLogEntry,
  getCultivationLogEntry,
  recordCultivationLogEntry
} from '../../../../src/services/cultivationLog.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { bedKeys } from '../../../../src/shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../src/shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../../src/shared/reactQuery/locationKeys';
import { plantInstanceKeys } from '../../../../src/shared/reactQuery/plantInstanceKeys';
import { reminderKeys } from '../../../../src/shared/reactQuery/reminderKeys';
import {
  buildHarvestEntry,
  buildSowingEntry,
  buildWateringEntry,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../../fixtures/cultivationLog/buildCultivationLogPage';
import { buildHarvestRequest } from '../../../fixtures/cultivationLog/buildCultivationLogRequest';
import {
  createLogHookHarness,
  LOG_USER_ID,
  signInLogUser
} from '../cultivationLogHookHarness';

vi.mock('../../../../src/services/cultivationLog.service', () => ({
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn(),
  getCultivationLogEntry: vi.fn()
}));

const mockedRecord = vi.mocked(recordCultivationLogEntry);
const mockedDelete = vi.mocked(deleteCultivationLogEntry);
const mockedRead = vi.mocked(getCultivationLogEntry);

function apiError(status: number): ApiError {
  return new ApiError('server text', status);
}

function cached(entries: CultivationLogEntry[]) {
  return {
    pages: [buildCultivationLogPage(entries)],
    pageParams: [undefined]
  };
}

function renderMutations() {
  const harness = createLogHookHarness(
    new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
  );
  for (const key of [LIST_KEY, ...UNTOUCHED_KEYS]) {
    harness.queryClient.setQueryData(key, []);
  }
  const { result } = renderHook(() => useCultivationLogMutations(), {
    wrapper: harness.wrapper
  });
  const isInvalidated = (key: readonly unknown[]) =>
    harness.queryClient.getQueryState(key)?.isInvalidated;
  return { ...harness, result, isInvalidated };
}

const LIST_KEY = cultivationLogKeys.list(LOG_USER_ID, {});
const UNTOUCHED_KEYS = [
  bedKeys.withCrops(LOG_USER_ID),
  plantInstanceKeys.history(LOG_USER_ID, ['b1'], 'kept'),
  reminderKeys.list(LOG_USER_ID, {})
];
const GARDEN_KEYS = [
  plantInstanceKeys.byBeds(LOG_USER_ID, ['b1']),
  bedKeys.withCrops(LOG_USER_ID),
  locationKeys.layout('loc-1')
];

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
});

describe('useCultivationLogMutations', () => {
  it('records an entry and refreshes only the lists of the log', async () => {
    const entry = buildHarvestEntry();
    mockedRecord.mockResolvedValue(entry);
    const { queryClient, wrapper } = createLogHookHarness();
    for (const key of [LIST_KEY, ...UNTOUCHED_KEYS]) {
      queryClient.setQueryData(key, []);
    }
    const { result } = renderHook(() => useCultivationLogMutations(), {
      wrapper
    });
    const request = buildHarvestRequest();

    let recorded: unknown;
    await act(async () => {
      recorded = await result.current.record(request);
    });

    expect(recorded).toEqual({ status: 'saved', entry });
    expect(mockedRecord).toHaveBeenCalledWith(request);
    expect(queryClient.getQueryState(LIST_KEY)?.isInvalidated).toBe(true);
    expect(
      UNTOUCHED_KEYS.map((key) => queryClient.getQueryState(key)?.isInvalidated)
    ).toEqual([false, false, false]);
  });

  it('removes the entry from every cached list before refreshing them', async () => {
    mockedDelete.mockResolvedValue(undefined);
    const kept = buildWateringEntry({ id: logEntryId(1) });
    const removed = buildHarvestEntry({ id: logEntryId(2) });
    const filteredKey = cultivationLogKeys.list(LOG_USER_ID, {
      type: 'harvest'
    });
    const { queryClient, wrapper } = createLogHookHarness(
      new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
    );
    queryClient.setQueryData(LIST_KEY, cached([kept, removed]));
    queryClient.setQueryData(filteredKey, cached([removed]));
    for (const key of UNTOUCHED_KEYS) queryClient.setQueryData(key, []);
    const { result } = renderHook(() => useCultivationLogMutations(), {
      wrapper
    });

    await act(async () => {
      await result.current.remove(removed);
    });

    expect(mockedDelete).toHaveBeenCalledWith(removed.id, {
      reopensReminders: undefined
    });
    expect(queryClient.getQueryData(LIST_KEY)).toEqual(cached([kept]));
    expect(queryClient.getQueryData(filteredKey)).toEqual(cached([]));
    expect(
      [LIST_KEY, filteredKey].map(
        (key) => queryClient.getQueryState(key)?.isInvalidated
      )
    ).toEqual([true, true]);
    expect(
      UNTOUCHED_KEYS.map((key) => queryClient.getQueryState(key)?.isInvalidated)
    ).toEqual([false, false, false]);
  });

  it.each([
    [
      'the same data',
      buildHarvestEntry(),
      { status: 'saved', entry: buildHarvestEntry() }
    ],
    [
      'other data',
      buildHarvestEntry({ details: { yieldGrams: 1 } }),
      { status: 'recordedWithOtherData' }
    ]
  ])(
    'reads the entry after a conflict and tells it was recorded with %s',
    async (_case, stored, outcome) => {
      mockedRecord.mockRejectedValue(apiError(409));
      mockedRead.mockResolvedValue(stored);
      const { result, isInvalidated } = renderMutations();
      const request = buildHarvestRequest();

      let recorded: unknown;
      await act(async () => {
        recorded = await result.current.record(request);
      });

      expect(mockedRead).toHaveBeenCalledWith(request.id);
      expect(recorded).toEqual(outcome);
      expect(isInvalidated(LIST_KEY)).toBe(true);
    }
  );

  it.each([
    ['is missing', apiError(404), 'idTaken'],
    ['fails', apiError(500), 'unverified'],
    ['gets no answer', new NetworkError(new TypeError('offline')), 'unverified']
  ])(
    'asks to save again when the entry of a conflict %s',
    async (_case, readError, status) => {
      mockedRecord.mockRejectedValue(apiError(409));
      mockedRead.mockRejectedValue(readError);
      const { result } = renderMutations();

      let recorded: unknown;
      await act(async () => {
        recorded = await result.current.record(buildHarvestRequest());
      });

      expect(recorded).toEqual({ status });
    }
  );

  it.each([
    ['a lost connection', new NetworkError(new TypeError('offline'))],
    ['a server failure', apiError(503)]
  ])(
    'refreshes the lists after %s, since it may be saved',
    async (_case, error) => {
      mockedRecord.mockRejectedValue(error);
      const { result, isInvalidated } = renderMutations();

      await act(async () => {
        await expect(result.current.record(buildHarvestRequest())).rejects.toBe(
          error
        );
      });

      expect(isInvalidated(LIST_KEY)).toBe(true);
      expect(UNTOUCHED_KEYS.map(isInvalidated)).toEqual([false, false, false]);
    }
  );

  it('refreshes the beds and the history when the place is gone', async () => {
    const error = apiError(404);
    mockedRecord.mockRejectedValue(error);
    const { result, isInvalidated } = renderMutations();

    await act(async () => {
      await expect(result.current.record(buildHarvestRequest())).rejects.toBe(
        error
      );
    });

    expect(UNTOUCHED_KEYS.map(isInvalidated)).toEqual([true, true, false]);
    expect(isInvalidated(LIST_KEY)).toBe(false);
  });

  it('refreshes nothing after a rejected entry', async () => {
    const error = apiError(400);
    mockedRecord.mockRejectedValue(error);
    const { result, isInvalidated } = renderMutations();

    await act(async () => {
      await expect(result.current.record(buildHarvestRequest())).rejects.toBe(
        error
      );
    });

    expect([LIST_KEY, ...UNTOUCHED_KEYS].map(isInvalidated)).toEqual([
      false,
      false,
      false,
      false
    ]);
  });

  it('verifies a recorded entry without saving it again and refreshes the lists', async () => {
    mockedRead.mockResolvedValue(buildHarvestEntry());
    const { result, isInvalidated } = renderMutations();

    let check: unknown;
    await act(async () => {
      check = await result.current.verify(buildHarvestRequest());
    });

    expect(mockedRecord).not.toHaveBeenCalled();
    expect(check).toEqual({ status: 'same', entry: buildHarvestEntry() });
    expect(isInvalidated(LIST_KEY)).toBe(true);
  });

  it('refreshes nothing when the verified entry does not exist', async () => {
    mockedRead.mockRejectedValue(apiError(404));
    const { result, isInvalidated } = renderMutations();

    let check: unknown;
    await act(async () => {
      check = await result.current.verify(buildHarvestRequest());
    });

    expect(check).toEqual({ status: 'absent' });
    expect([LIST_KEY, ...UNTOUCHED_KEYS].map(isInvalidated)).toEqual([
      false,
      false,
      false,
      false
    ]);
  });

  it('removes an entry that is already gone and refreshes the lists', async () => {
    mockedDelete.mockRejectedValue(apiError(404));
    const kept = buildWateringEntry({ id: logEntryId(1) });
    const gone = buildHarvestEntry({ id: logEntryId(2) });
    const { queryClient, result, isInvalidated } = renderMutations();
    queryClient.setQueryData(LIST_KEY, cached([kept, gone]));

    let removed: unknown;
    await act(async () => {
      removed = await result.current.remove(gone);
    });

    expect(removed).toBe('alreadyGone');
    expect(queryClient.getQueryData(LIST_KEY)).toEqual(cached([kept]));
    expect(isInvalidated(LIST_KEY)).toBe(true);
  });

  it.each([
    ['refreshes', 'a sowing', undefined, buildSowingEntry(), true],
    [
      'refreshes',
      'a sowing that is already gone',
      apiError(404),
      buildSowingEntry(),
      true
    ],
    ['keeps', 'a watering', undefined, buildWateringEntry(), false]
  ])(
    '%s the crops, the beds and the plans after deleting %s',
    async (_verb, _label, failure, entry, isRefreshed) => {
      if (failure) mockedDelete.mockRejectedValue(failure);
      else mockedDelete.mockResolvedValue(undefined);
      const { queryClient, result, isInvalidated } = renderMutations();
      queryClient.setQueryData(LIST_KEY, cached([entry]));
      for (const key of GARDEN_KEYS) queryClient.setQueryData(key, []);

      await act(async () => {
        await result.current.remove(entry);
      });

      expect(GARDEN_KEYS.map(isInvalidated)).toEqual(
        GARDEN_KEYS.map(() => isRefreshed)
      );
    }
  );

  it('keeps the entry when the deletion fails', async () => {
    const error = apiError(500);
    mockedDelete.mockRejectedValue(error);
    const entry = buildHarvestEntry();
    const { queryClient, result } = renderMutations();
    queryClient.setQueryData(LIST_KEY, cached([entry]));

    await act(async () => {
      await expect(result.current.remove(entry)).rejects.toBe(error);
    });

    expect(queryClient.getQueryData(LIST_KEY)).toEqual(cached([entry]));
  });
});
