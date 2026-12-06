import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLayoutCropRetirement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutCropRetirement';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const saved = buildCropPlacementItem({ id: 'saved', enteredAt: '2026-03-01' });
const unsaved = buildCropPlacementItem({ id: 'new', isNew: true });
const future = buildCropPlacementItem({
  id: 'future',
  enteredAt: '2026-12-20'
});
const HARVESTED = { reason: 'harvested', endedAt: '2026-12-06' } as const;

function setup(initialCrops: readonly CropPlacementItem[]) {
  const removeCrops = vi.fn();
  const selectCropIds = vi.fn();
  const view = renderHook(
    ({ selectedCrops }) =>
      useLayoutCropRetirement({ selectedCrops, removeCrops, selectCropIds }),
    { initialProps: { selectedCrops: initialCrops } }
  );
  return { ...view, removeCrops, selectCropIds };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 6, 10, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useLayoutCropRetirement', () => {
  it('can retire a selection with a saved crop that entered before today', () => {
    const { result } = setup([saved]);

    expect(result.current.canRetire).toBe(true);
    expect(result.current.isOpen).toBe(false);
  });

  it('cannot retire a selection of new crops or crops entering after today', () => {
    const { result } = setup([unsaved, future]);

    expect(result.current.canRetire).toBe(false);
  });

  it('opens with a plan bounded by today', () => {
    const { result } = setup([saved, future]);

    act(() => result.current.open());

    expect(result.current.isOpen).toBe(true);
    expect(result.current.plan.maxEndDay).toBe('2026-12-06');
    expect(result.current.plan.minEndDay).toBe('2026-03-01');
  });

  it('keeps the plan of the opening day while the dialog stays open', () => {
    const { result, rerender } = setup([saved]);
    act(() => result.current.open());

    vi.setSystemTime(new Date(2026, 11, 7, 0, 5));
    rerender({ selectedCrops: [saved, unsaved] });

    expect(result.current.plan.maxEndDay).toBe('2026-12-06');
    expect(result.current.plan.unsaved).toEqual([]);
  });

  it('retires the plan crops in one call and keeps the future entries selected', () => {
    const { result, removeCrops, selectCropIds } = setup([
      saved,
      unsaved,
      future
    ]);
    act(() => result.current.open());

    act(() => result.current.confirm(HARVESTED));

    expect(removeCrops).toHaveBeenCalledExactlyOnceWith(
      ['saved', 'new'],
      HARVESTED
    );
    expect(selectCropIds).toHaveBeenCalledWith(new Set(['future']));
    expect(result.current.isOpen).toBe(false);
  });

  it('clears the selection when every crop leaves the plan', () => {
    const { result, selectCropIds } = setup([saved]);
    act(() => result.current.open());

    act(() => result.current.confirm(HARVESTED));

    expect(selectCropIds).toHaveBeenCalledWith(new Set());
  });

  it('closes without touching the draft or the selection on cancel', () => {
    const { result, removeCrops, selectCropIds } = setup([saved]);
    act(() => result.current.open());

    act(() => result.current.cancel());

    expect(result.current.isOpen).toBe(false);
    expect(removeCrops).not.toHaveBeenCalled();
    expect(selectCropIds).not.toHaveBeenCalled();
  });
});
