import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LAYOUT_SAVE_RESULTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { CORRECTED_SOWING_DAY } from '../../../../fixtures/plantInstances/buildCropCorrection';
import {
  buildLayoutCreateInput,
  buildPlantInstance
} from '../../../../fixtures/plantInstances/buildPlantInstance';
import {
  BED_A,
  BED_B,
  correct,
  renderCorrectedPlan,
  retire,
  save,
  type PlanResult
} from '../../../../test-utils/correctedPlanDraft';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedPlace = vi.mocked(batchPlacePlantInstances);
const mockedRemove = vi.mocked(batchRemovePlantInstances);
const mockedUpdate = vi.mocked(batchUpdatePlantInstances);

beforeEach(() => {
  vi.resetAllMocks();
  mockedPlace.mockResolvedValue({ data: [] });
  mockedRemove.mockResolvedValue(undefined);
  mockedUpdate.mockImplementation(async ({ items }) => ({
    data: items.map(({ id, version }) =>
      buildPlantInstance({ id, version: version + 1 })
    )
  }));
});

function sowingDayRejected(): ApiError {
  return new ApiError('Validation failed', 400, {
    'items.0.sownAt': 'sownAt must not be after transplantedAt'
  });
}

function addNewCrop(result: PlanResult): void {
  act(() => {
    result.current.addCrops([buildLayoutCreateInput({ bedId: BED_A })]);
  });
}

async function sentOnRetry(result: PlanResult) {
  vi.clearAllMocks();
  await save(result);
  return {
    updated: mockedUpdate.mock.calls.map(([{ items }]) => items),
    removed: mockedRemove.mock.calls.flatMap(([{ items }]) =>
      items.map(({ id }) => id)
    ),
    created: mockedPlace.mock.calls.length
  };
}

describe('useLayoutPlantingDraft - failed save with corrections', () => {
  it('keeps the rejected correction, every removal and the rest when stage 1 fails', async () => {
    const { result, invalidateBeds } = renderCorrectedPlan();
    correct(result, 'a1', 'b1');
    retire(result, 'a1', 'b1');
    addNewCrop(result);
    mockedUpdate
      .mockResolvedValueOnce({
        data: [buildPlantInstance({ id: 'a1', version: 4 })]
      })
      .mockRejectedValueOnce(sowingDayRejected());

    expect(await save(result)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.cropDataRejected,
      cropName: 'Pimiento',
      field: 'sownAt',
      remainingCount: result.current.pendingCount
    });

    expect(mockedRemove).not.toHaveBeenCalled();
    expect(new Set(invalidateBeds.mock.calls[0][0])).toEqual(
      new Set([BED_A, BED_B])
    );
    expect(result.current.pendingCount).toBe(4);
    expect(await sentOnRetry(result)).toEqual({
      updated: [[{ id: 'b1', version: 3, sownAt: CORRECTED_SOWING_DAY }]],
      removed: ['a1', 'b1'],
      created: 1
    });
  });

  it('keeps the rejected removal without its correction when stage 2 fails', async () => {
    const { result } = renderCorrectedPlan();
    correct(result, 'a1', 'a2', 'b1');
    retire(result, 'a1', 'b1');
    addNewCrop(result);
    mockedRemove
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new ApiError('Server error', 500));

    expect(await save(result)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.error,
      remainingCount: 3
    });

    expect(mockedPlace).not.toHaveBeenCalled();
    expect(result.current.pendingCount).toBe(3);
    expect(await sentOnRetry(result)).toEqual({
      updated: [[{ id: 'a2', version: 3, sownAt: CORRECTED_SOWING_DAY }]],
      removed: ['b1'],
      created: 1
    });
  });

  it('keeps the changes of the rejected bed and the new crops when stage 3 fails', async () => {
    const { result } = renderCorrectedPlan();
    correct(result, 'a1', 'a2', 'b1');
    retire(result, 'a1');
    act(() => result.current.moveCrop('b1', { x: 9, y: 9 }));
    addNewCrop(result);
    mockedUpdate
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({ data: [] })
      .mockRejectedValueOnce(sowingDayRejected());

    expect(await save(result)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.cropDataRejected,
      cropName: 'Lechuga',
      field: 'sownAt',
      remainingCount: result.current.pendingCount
    });

    expect(mockedPlace).not.toHaveBeenCalled();
    expect(await sentOnRetry(result)).toEqual({
      updated: [[{ id: 'a2', version: 3, sownAt: CORRECTED_SOWING_DAY }]],
      removed: [],
      created: 1
    });
  });

  it('keeps only the rejected new crops when stage 4 fails', async () => {
    const { result } = renderCorrectedPlan();
    correct(result, 'a1', 'b1');
    retire(result, 'a1');
    addNewCrop(result);
    mockedPlace.mockRejectedValueOnce(new ApiError('Server error', 500));

    expect(await save(result)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.error,
      remainingCount: 1
    });

    expect(result.current.pendingCount).toBe(1);
    expect(await sentOnRetry(result)).toEqual({
      updated: [],
      removed: [],
      created: 1
    });
  });

  it('names the new crop whose sowing day is rejected', async () => {
    const { result } = renderCorrectedPlan();
    addNewCrop(result);
    mockedPlace.mockRejectedValueOnce(sowingDayRejected());

    expect(await save(result)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.cropDataRejected,
      cropName: 'Tomate',
      field: 'sownAt'
    });
    expect(result.current.pendingCount).toBe(1);
  });
});
