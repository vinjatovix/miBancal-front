import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLayoutPlantingDraft } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import { useLayoutPlantingHistory } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingHistory';
import {
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import {
  buildCropToCorrect,
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import {
  buildCropPlacementItem,
  buildPlantInstance
} from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const BED_ID = 'bed-1';
const OTHER_DAY = '2026-12-10';
const CORRECTION = { sownAt: CORRECTED_SOWING_DAY };

function cropIds(count: number): readonly string[] {
  return Array.from({ length: count }, (_, index) => `crop-${index + 1}`);
}

function renderPlan(count: number) {
  const cropsByBed = new Map([
    [
      BED_ID,
      cropIds(count).map((id) => buildCropPlacementItem({ id, bedId: BED_ID }))
    ]
  ]);
  const invalidateBeds = vi.fn().mockResolvedValue(undefined);
  return renderHook(() => {
    const draft = useLayoutPlantingDraft({ cropsByBed, invalidateBeds });
    const history = useLayoutPlantingHistory(draft, draft.effectiveCropsByBed);
    return { draft, history };
  });
}

type Result = ReturnType<typeof renderPlan>['result'];

function sowingDays(result: Result): ReadonlySet<string | undefined> {
  const crops = result.current.draft.effectiveCropsByBed.get(BED_ID) ?? [];
  return new Set(crops.map((crop) => crop.sownAt));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(batchUpdatePlantInstances).mockResolvedValue({ data: [] });
});

describe('useLayoutPlantingHistory - corrections', () => {
  it.each([1, 100])('undoes and redoes %i crops in one step', (count) => {
    const { result } = renderPlan(count);

    act(() =>
      result.current.history.correctCrops(
        cropIds(count).map((cropId) => buildCropToCorrect({ cropId })),
        CORRECTION
      )
    );
    expect(result.current.draft.pendingCount).toBe(count);
    expect(sowingDays(result)).toEqual(new Set([CORRECTED_SOWING_DAY]));

    act(() => result.current.history.undo());
    expect(result.current.draft.pendingCount).toBe(0);
    expect(result.current.history.canUndo).toBe(false);

    act(() => result.current.history.redo());
    expect(result.current.draft.pendingCount).toBe(count);
    expect(sowingDays(result)).toEqual(new Set([CORRECTED_SOWING_DAY]));
    expect(result.current.history.canRedo).toBe(false);
  });

  it('gives each crop its own previous day back', () => {
    const { result } = renderPlan(2);
    const correct = (cropId: string, from: string, to: string) =>
      act(() =>
        result.current.history.correctCrops(
          [buildCropToCorrect({ cropId, values: { sownAt: from } })],
          { sownAt: to }
        )
      );
    correct('crop-1', SAVED_SOWING_DAY, OTHER_DAY);

    act(() =>
      result.current.history.correctCrops(
        [
          buildCropToCorrect({ values: { sownAt: OTHER_DAY } }),
          buildCropToCorrect({ cropId: 'crop-2' })
        ],
        CORRECTION
      )
    );
    act(() => result.current.history.undo());

    expect(result.current.draft.pendingCount).toBe(1);
    expect(sowingDays(result)).toEqual(new Set([OTHER_DAY, undefined]));
  });

  it('adds no step when no value changes', () => {
    const { result } = renderPlan(1);

    act(() =>
      result.current.history.correctCrops([buildCropToCorrect()], {
        sownAt: SAVED_SOWING_DAY
      })
    );

    expect(result.current.history.canUndo).toBe(false);
    expect(result.current.draft.hasChanges).toBe(false);
  });

  it('creates the opposite correction after a partial save', async () => {
    vi.mocked(batchUpdatePlantInstances).mockResolvedValue({
      data: [buildPlantInstance({ id: 'crop-1', version: 2 })]
    });
    vi.mocked(batchRemovePlantInstances).mockRejectedValue(
      new ApiError('failed', 500)
    );
    const { result } = renderPlan(1);
    act(() =>
      result.current.history.correctCrops([buildCropToCorrect()], CORRECTION)
    );
    act(() =>
      result.current.history.removeCrops(['crop-1'], {
        reason: 'dead',
        endedAt: SAVED_SOWING_DAY
      })
    );
    await act(async () => {
      await result.current.draft.save();
    });
    expect(result.current.draft.pendingCount).toBe(1);

    act(() => result.current.history.undo());
    act(() => result.current.history.undo());

    expect(result.current.draft.pendingCount).toBe(1);
    expect(sowingDays(result)).toEqual(new Set([SAVED_SOWING_DAY]));
  });
});
