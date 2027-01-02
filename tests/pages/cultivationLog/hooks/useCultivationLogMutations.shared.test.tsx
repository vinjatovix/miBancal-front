import { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCultivationLogMutations } from '../../../../src/pages/cultivationLog/hooks/useCultivationLogMutations';
import {
  deleteCultivationLogEntry,
  recordCultivationLogEntry
} from '../../../../src/services/cultivationLog.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { bedKeys } from '../../../../src/shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../src/shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../../src/shared/reactQuery/locationKeys';
import { plantInstanceKeys } from '../../../../src/shared/reactQuery/plantInstanceKeys';
import type { CachedCultivationLog } from '../../../../src/pages/cultivationLog/utils/cultivationLogCache';
import { buildHarvestRequest } from '../../../fixtures/cultivationLog/buildCultivationLogRequest';
import { buildWateringEntry } from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../../fixtures/cultivationLog/buildCultivationLogPage';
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

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
});

describe('useCultivationLogMutations (shared garden invalidation)', () => {
  it('invalidates locations, beds and crop history when recording an entry fails with 404', async () => {
    const error = new ApiError('Not found', 404);
    mockedRecord.mockRejectedValue(error);

    const harness = createLogHookHarness(
      new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
    );
    const locationsKey = locationKeys.lists(LOG_USER_ID);
    const sharedBedsKey = [
      ...bedKeys.withCrops(LOG_USER_ID),
      { locationId: 'loc-shared' }
    ];
    const historyKey = plantInstanceKeys.lists(LOG_USER_ID);

    harness.queryClient.setQueryData(locationsKey, []);
    harness.queryClient.setQueryData(sharedBedsKey, []);
    harness.queryClient.setQueryData(historyKey, []);

    const { result } = renderHook(() => useCultivationLogMutations(), {
      wrapper: harness.wrapper
    });

    await act(async () => {
      await expect(result.current.record(buildHarvestRequest())).rejects.toBe(
        error
      );
    });

    expect(harness.queryClient.getQueryState(locationsKey)?.isInvalidated).toBe(
      true
    );
    expect(
      harness.queryClient.getQueryState(sharedBedsKey)?.isInvalidated
    ).toBe(true);
    expect(harness.queryClient.getQueryState(historyKey)?.isInvalidated).toBe(
      true
    );
  });

  it('refetches the list without removing the entry when deletion fails with 403', async () => {
    const error = new ApiError('Forbidden', 403);
    mockedDelete.mockRejectedValue(error);

    const harness = createLogHookHarness();
    const entry = buildWateringEntry({ id: 'entry-forbidden' });
    const listKey = cultivationLogKeys.lists(LOG_USER_ID);
    harness.queryClient.setQueryData(listKey, {
      pages: [buildCultivationLogPage([entry])],
      pageParams: [undefined]
    });

    const { result } = renderHook(() => useCultivationLogMutations(), {
      wrapper: harness.wrapper
    });

    await act(async () => {
      await expect(result.current.remove(entry)).rejects.toBe(error);
    });

    const cached =
      harness.queryClient.getQueryData<CachedCultivationLog>(listKey);
    expect(cached?.pages[0]?.data).toEqual([{ ...entry, permission: 'owner' }]);
    expect(harness.queryClient.getQueryState(listKey)?.isInvalidated).toBe(
      true
    );
  });
});
