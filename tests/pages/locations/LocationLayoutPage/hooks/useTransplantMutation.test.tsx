import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useTransplantMutation,
  type TransplantSubmission
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useTransplantMutation';
import { transplantPlantInstances } from '../../../../../src/services/plantInstances.service';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../../src/shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import { reminderKeys } from '../../../../../src/shared/reactQuery/reminderKeys';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import {
  TEST_USER_ID,
  createProvidersWrapper
} from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  transplantPlantInstances: vi.fn()
}));

const mockedTransplant = vi.mocked(transplantPlantInstances);

const SUBMISSION: TransplantSubmission = {
  request: {
    transplantedAt: '2026-12-21',
    items: [{ id: 'crop-1', version: 2, bedId: 'bed-2' }]
  },
  sourceBedIds: ['bed-1'],
  destinationBedId: 'bed-2',
  sourceLocationId: 'loc-1',
  destinationLocationId: 'loc-2'
};

function setup() {
  const queryClient = createTestQueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const { result } = renderHook(() => useTransplantMutation(), {
    wrapper: createProvidersWrapper(queryClient)
  });
  return { result, invalidate };
}

function invalidatedKeys(invalidate: ReturnType<typeof setup>['invalidate']) {
  return invalidate.mock.calls.map(([filters]) => filters?.queryKey);
}

async function submit(result: ReturnType<typeof setup>['result']) {
  await act(async () => {
    await result.current.mutateAsync(SUBMISSION).catch(() => undefined);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useTransplantMutation', () => {
  it('sends one transplant request per submission', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { result } = setup();

    await submit(result);

    expect(mockedTransplant).toHaveBeenCalledExactlyOnceWith(
      SUBMISSION.request
    );
  });

  it('does not retry a rejection', async () => {
    mockedTransplant.mockRejectedValue(new Error('conflict'));
    const { result } = setup();

    await submit(result);

    expect(mockedTransplant).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a success', () => mockedTransplant.mockResolvedValue([])],
    ['a rejection', () => mockedTransplant.mockRejectedValue(new Error('x'))]
  ])(
    'invalidates the source and destination beds after %s',
    async (_label, serve) => {
      serve();
      const { result, invalidate } = setup();

      await submit(result);

      const keys = invalidatedKeys(invalidate);
      expect(keys).toContainEqual(bedKeys.detail(TEST_USER_ID, 'bed-1'));
      expect(keys).toContainEqual(bedKeys.detail(TEST_USER_ID, 'bed-2'));
    }
  );

  it('invalidates the cultivation log and the reminders after a success', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { result, invalidate } = setup();

    await submit(result);

    const keys = invalidatedKeys(invalidate);
    expect(keys).toContainEqual(cultivationLogKeys.lists(TEST_USER_ID));
    expect(keys).toContainEqual(reminderKeys.lists(TEST_USER_ID));
  });

  it('invalidates the outlook of both locations after a success', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { result, invalidate } = setup();

    await submit(result);

    const keys = invalidatedKeys(invalidate);
    expect(keys).toContainEqual(
      locationKeys.anomalyOutlook(TEST_USER_ID, 'loc-1')
    );
    expect(keys).toContainEqual(
      locationKeys.anomalyOutlook(TEST_USER_ID, 'loc-2')
    );
  });

  it('does not invalidate the cultivation log after a rejection', async () => {
    mockedTransplant.mockRejectedValue(new Error('conflict'));
    const { result, invalidate } = setup();

    await submit(result);

    expect(invalidatedKeys(invalidate)).not.toContainEqual(
      cultivationLogKeys.lists(TEST_USER_ID)
    );
  });
});
