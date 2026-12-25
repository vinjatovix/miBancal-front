import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CROP_DETAILS_STATUSES } from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { useSelectedCropDetails } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useSelectedCropDetails';
import type { CropCorrections } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import {
  getAllPlantInstancesByBeds,
  type PlantInstanceListResult
} from '../../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../../src/shared/errors/ApiError';
import { buildCropCorrection } from '../../../../../fixtures/plantInstances/buildCropCorrection';
import {
  buildCropPlacementItem,
  buildPlantInstance
} from '../../../../../fixtures/plantInstances/buildPlantInstance';
import { createTestQueryClient } from '../../../../../test-utils/createTestQueryClient';
import { flushBatchedReads } from '../../../../../test-utils/flushBatchedReads';
import { createProvidersWrapper } from '../../../../../test-utils/providersWrapper';

vi.mock('../../../../../../src/services/plantInstances.service', () => ({
  getAllPlantInstancesByBeds: vi.fn()
}));

const mockedGetCrops = vi.mocked(getAllPlantInstancesByBeds);
const { loading, ready, error } = CROP_DETAILS_STATUSES;
const NO_CORRECTIONS: CropCorrections = new Map();

function plan(version = 1) {
  return new Map(
    [
      ['a1', 'bed-a'],
      ['a2', 'bed-a'],
      ['b1', 'bed-b']
    ].map(([id, bedId]) => [id, buildCropPlacementItem({ id, bedId, version })])
  );
}

function answer(version = 1): PlantInstanceListResult {
  return {
    data: [...plan(version).values()].map(({ id, bedId }) =>
      buildPlantInstance({ id, bedId, version, sownAt: '2026-10-01' })
    )
  };
}

function props(
  selected: readonly string[],
  overrides: Partial<Parameters<typeof useSelectedCropDetails>[0]> = {}
) {
  return {
    userId: 'user-1',
    serverById: plan(),
    selectedCropIds: new Set(selected),
    corrections: NO_CORRECTIONS,
    ...overrides
  };
}

function renderDetails(initialProps: ReturnType<typeof props>) {
  return renderHook(useSelectedCropDetails, {
    initialProps,
    wrapper: createProvidersWrapper(createTestQueryClient())
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetCrops.mockResolvedValue(answer());
});

describe('useSelectedCropDetails', () => {
  it('loads the bed of the selected crops', async () => {
    const { result } = renderDetails(props(['a1', 'a2']));
    expect(result.current.status).toBe(loading);

    await waitFor(() => expect(result.current.status).toBe(ready));

    expect(mockedGetCrops.mock.calls).toEqual([[['bed-a']]]);
    expect(result.current.detailsById.get('a1')?.sownAt).toBe('2026-10-01');
  });

  it('asks for nothing without saved crops', async () => {
    const { result } = renderDetails(props(['new-1']));
    await flushBatchedReads();

    expect(result.current.status).toBe(ready);
    expect(mockedGetCrops).not.toHaveBeenCalled();
  });

  it('loads the beds with pending corrections without a selection', async () => {
    const { result } = renderDetails(
      props([], { corrections: new Map([['b1', buildCropCorrection()]]) })
    );

    await waitFor(() =>
      expect(result.current.detailsById.has('b1')).toBe(true)
    );
    expect(mockedGetCrops.mock.calls).toEqual([[['bed-b']]]);
  });

  it('reports the failure and loads again on retry', async () => {
    const failure = new ApiError('Server error', 500);
    mockedGetCrops.mockRejectedValueOnce(failure);
    const { result } = renderDetails(props(['a1']));
    await waitFor(() => expect(result.current.status).toBe(error));
    expect(result.current.error).toBe(failure);

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe(ready));
    expect(mockedGetCrops).toHaveBeenCalledTimes(2);
  });

  it('loads every failed bed again on retry', async () => {
    mockedGetCrops.mockRejectedValueOnce(new ApiError('Server error', 500));
    const { result } = renderDetails(props(['a1', 'b1']));
    await waitFor(() => expect(result.current.status).toBe(error));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe(ready));
    expect([...result.current.detailsById.keys()]).toEqual(['a1', 'a2', 'b1']);
  });

  it('stays ready when only the bed of an unselected correction fails', async () => {
    const { result, rerender } = renderDetails(props(['a1']));
    await waitFor(() => expect(result.current.status).toBe(ready));
    mockedGetCrops.mockRejectedValue(new ApiError('Server error', 500));

    rerender(
      props(['a1'], { corrections: new Map([['b1', buildCropCorrection()]]) })
    );
    expect(result.current.status).toBe(ready);
    await waitFor(() => expect(mockedGetCrops).toHaveBeenCalledTimes(2));
    await flushBatchedReads();

    expect(result.current.status).toBe(ready);
  });

  it('ignores the answer of the previous selection', async () => {
    const answers: ((value: PlantInstanceListResult) => void)[] = [];
    mockedGetCrops
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answers.push(resolve);
        })
      )
      .mockReturnValueOnce(new Promise(() => undefined));
    const { result, rerender } = renderDetails(props(['a1']));
    await waitFor(() => expect(mockedGetCrops).toHaveBeenCalledTimes(1));

    rerender(props(['b1']));
    answers.forEach((resolve) => resolve(answer()));
    await flushBatchedReads();

    expect(result.current.status).toBe(loading);
  });

  it('does not ask again when the same bed is selected later', async () => {
    const { result, rerender } = renderDetails(props(['a1']));
    await waitFor(() => expect(result.current.status).toBe(ready));

    rerender(props([]));
    rerender(props(['a2']));

    expect(result.current.status).toBe(ready);
    await flushBatchedReads();
    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
  });

  it('repeats the request once when the data is older than the plan', async () => {
    mockedGetCrops
      .mockResolvedValueOnce(answer(1))
      .mockResolvedValueOnce(answer(2));
    const { result } = renderDetails(props(['a1'], { serverById: plan(2) }));

    await waitFor(() => expect(result.current.status).toBe(ready));

    expect(result.current.detailsById.get('a1')?.version).toBe(2);
    expect(mockedGetCrops).toHaveBeenCalledTimes(2);
  });

  it('reports an error when the repeated request is also old', async () => {
    const { result } = renderDetails(props(['a1'], { serverById: plan(2) }));

    await waitFor(() => expect(result.current.status).toBe(error));
    await flushBatchedReads();

    expect(mockedGetCrops).toHaveBeenCalledTimes(2);
  });

  it('accepts data newer than the plan', async () => {
    mockedGetCrops.mockResolvedValue(answer(3));
    const { result } = renderDetails(props(['a1']));

    await waitFor(() => expect(result.current.status).toBe(ready));
    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
  });
});
