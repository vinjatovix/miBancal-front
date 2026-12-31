import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLayoutPlantingDraft } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import { useLayoutPlantingHistory } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingHistory';
import { batchPlacePlantInstances } from '../../../../../src/services/plantInstances.service';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  buildCropPlacementItem,
  buildLayoutCreateInput
} from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);

const BED_ID = 'bed-1';
const EMPTY_BEDS: ReadonlyMap<string, readonly CropPlacementItem[]> = new Map([
  [BED_ID, []]
]);
const THREE_WEEKS_AGO = '2026-12-04';
const YESTERDAY = '2026-12-24';

function renderDraft(cropsByBed = EMPTY_BEDS) {
  return renderHook(() => {
    const draft = useLayoutPlantingDraft({
      today: '2026-12-25',
      cropsByBed,
      invalidateBeds: vi.fn().mockResolvedValue(undefined)
    });
    const history = useLayoutPlantingHistory(draft, draft.effectiveCropsByBed);
    return { draft, history };
  });
}

type Rendered = ReturnType<typeof renderDraft>['result'];

function sowingDays(result: Rendered): readonly (string | undefined)[] {
  const crops = result.current.draft.effectiveCropsByBed.get(BED_ID) ?? [];
  return crops.map((crop) => crop.sownAt);
}

function sowOn(result: Rendered, days: readonly string[]): readonly string[] {
  let ids: readonly string[] = [];
  act(() => {
    ids = result.current.history.addCrops(
      days.map((sownAt) => buildLayoutCreateInput({ bedId: BED_ID, sownAt }))
    );
  });
  return ids;
}

describe('useLayoutPlantingDraft sowing day', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedBatchPlace.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the day of each new crop', () => {
    const { result } = renderDraft();

    sowOn(result, [THREE_WEEKS_AGO, YESTERDAY]);

    expect(sowingDays(result)).toEqual([THREE_WEEKS_AGO, YESTERDAY]);
  });

  it('recovers the day of a new crop when its deletion is undone', () => {
    const { result } = renderDraft();
    const [id] = sowOn(result, [THREE_WEEKS_AGO]);

    act(() => result.current.history.removeCrops([id]));
    expect(sowingDays(result)).toEqual([]);
    act(() => result.current.history.undo());

    expect(sowingDays(result)).toEqual([THREE_WEEKS_AGO]);
  });

  it('does not sow a saved crop again when its deletion is undone', () => {
    const saved = buildCropPlacementItem({
      bedId: BED_ID,
      sownAt: THREE_WEEKS_AGO
    });
    const { result } = renderDraft(new Map([[BED_ID, [saved]]]));

    act(() => result.current.history.removeCrops([saved.id]));
    expect(sowingDays(result)).toEqual([]);
    act(() => result.current.history.undo());

    expect(sowingDays(result)).toEqual([THREE_WEEKS_AGO]);
    expect(result.current.draft.pendingCount).toBe(0);
  });

  it('keeps the day after undoing and redoing the sowing', () => {
    const { result } = renderDraft();
    sowOn(result, [THREE_WEEKS_AGO]);

    act(() => result.current.history.undo());
    expect(sowingDays(result)).toEqual([]);
    act(() => result.current.history.redo());

    expect(sowingDays(result)).toEqual([THREE_WEEKS_AGO]);
  });

  it('sends the day of the draft when the plan is saved after midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 24, 23, 59));
    const { result } = renderDraft();
    sowOn(result, [YESTERDAY]);

    vi.setSystemTime(new Date(2026, 11, 25, 0, 1));
    await act(async () => {
      await result.current.draft.save();
    });

    expect(mockedBatchPlace).toHaveBeenCalledTimes(1);
    const [request] = mockedBatchPlace.mock.calls[0];
    expect(request.items.map((item) => item.sownAt)).toEqual([YESTERDAY]);
  });
});
