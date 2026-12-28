import { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCultivationLogMutations } from '../../../../src/pages/cultivationLog/hooks/useCultivationLogMutations';
import { recordCultivationLogEntry } from '../../../../src/services/cultivationLog.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { bedKeys } from '../../../../src/shared/reactQuery/bedKeys';
import { buildHarvestRequest } from '../../../fixtures/cultivationLog/buildCultivationLogRequest';
import {
  createLogHookHarness,
  LOG_USER_ID,
  signInLogUser
} from '../cultivationLogHookHarness';

vi.mock('../../../../src/services/cultivationLog.service', () => ({
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getCultivationLogEntry: vi.fn()
}));

const mockedRecord = vi.mocked(recordCultivationLogEntry);

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
});

describe('useCultivationLogMutations (shared garden invalidation)', () => {
  it('invalidates shared location beds when recording an entry fails with 404', async () => {
    const error = new ApiError('Not found', 404);
    mockedRecord.mockRejectedValue(error);

    const harness = createLogHookHarness(
      new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
    );
    const sharedBedsKey = [
      ...bedKeys.withCrops(LOG_USER_ID),
      { locationId: 'loc-shared' }
    ];
    harness.queryClient.setQueryData(sharedBedsKey, []);

    const { result } = renderHook(() => useCultivationLogMutations(), {
      wrapper: harness.wrapper
    });

    await act(async () => {
      await expect(result.current.record(buildHarvestRequest())).rejects.toBe(
        error
      );
    });

    expect(
      harness.queryClient.getQueryState(sharedBedsKey)?.isInvalidated
    ).toBe(true);
  });
});
