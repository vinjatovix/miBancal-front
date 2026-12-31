import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CROP_REMOVAL_PLANS } from '../../../../../src/components/beds/layout/cropRetirementPlan';
import { useLayoutCropRetirement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutCropRetirement';
import { CROP_END_REASONS } from '../../../../../src/types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  PlantingBed
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const saved = buildCropPlacementItem({ id: 'saved', enteredAt: '2026-03-01' });
const unsaved = buildCropPlacementItem({ id: 'new', isNew: true });
const future = buildCropPlacementItem({
  id: 'future',
  enteredAt: '2026-12-20'
});
const HARVESTED = { reason: 'harvested', endedAt: '2026-12-06' } as const;
const THINNED = {
  reason: CROP_END_REASONS.thinned,
  endedAt: '2026-12-05'
} as const;
const NOT_GERMINATED = { reason: CROP_END_REASONS.notGerminated } as const;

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
    expect(result.current.plan).toMatchObject({
      maxEndDay: '2026-12-06',
      minEndDay: '2026-03-01'
    });
  });

  it('keeps the plan of the opening day while the dialog stays open', () => {
    const { result, rerender } = setup([saved]);
    act(() => result.current.open());

    vi.setSystemTime(new Date(2026, 11, 7, 0, 5));
    rerender({ selectedCrops: [saved, unsaved] });

    expect(result.current.plan).toMatchObject({
      maxEndDay: '2026-12-06',
      unsaved: []
    });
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

  it('retires all seeds of the hole in a seedbed even if only one was selected', () => {
    const seedbedBed: PlantingBed = {
      id: 'bed-seedbed',
      name: 'Semillero',
      width: 100,
      height: 100,
      shape: { kind: 'rectangle' },
      bedType: 'seedbed'
    };
    const seed1 = buildCropPlacementItem({
      id: 's1',
      bedId: 'bed-seedbed',
      holeId: 'hole-1',
      enteredAt: '2026-03-01'
    });
    const seed2 = buildCropPlacementItem({
      id: 's2',
      bedId: 'bed-seedbed',
      holeId: 'hole-1',
      enteredAt: '2026-03-01'
    });
    const removeCrops = vi.fn();
    const { result } = renderHook(() =>
      useLayoutCropRetirement({
        selectedCrops: [seed1],
        removeCrops,
        selectCropIds: vi.fn(),
        allCrops: [seed1, seed2],
        bedsById: new Map([['bed-seedbed', seedbedBed]])
      })
    );

    act(() => result.current.open());
    act(() => result.current.confirm(HARVESTED));

    expect(removeCrops).toHaveBeenCalledWith(['s1', 's2'], HARVESTED);
  });

  it('retires only selected crop in a normal bed', () => {
    const normalBed: PlantingBed = {
      id: 'bed-ground',
      name: 'Bancal suelo',
      width: 100,
      height: 100,
      shape: { kind: 'rectangle' },
      bedType: 'in_ground'
    };
    const crop1 = buildCropPlacementItem({
      id: 'c1',
      bedId: 'bed-ground',
      holeId: 'hole-1',
      enteredAt: '2026-03-01'
    });
    const crop2 = buildCropPlacementItem({
      id: 'c2',
      bedId: 'bed-ground',
      holeId: 'hole-1',
      enteredAt: '2026-03-01'
    });
    const removeCrops = vi.fn();
    const { result } = renderHook(() =>
      useLayoutCropRetirement({
        selectedCrops: [crop1],
        removeCrops,
        selectCropIds: vi.fn(),
        allCrops: [crop1, crop2],
        bedsById: new Map([['bed-ground', normalBed]])
      })
    );

    act(() => result.current.open());
    act(() => result.current.confirm(HARVESTED));

    expect(removeCrops).toHaveBeenCalledWith(['c1'], HARVESTED);
  });

  it('openThinning removes only the given seed as thinned on its day and keeps the provided keep set selected', () => {
    const cropToRetire = buildCropPlacementItem({
      id: 'r1',
      enteredAt: '2026-03-01'
    });
    const cropToKeep = buildCropPlacementItem({
      id: 'k1',
      enteredAt: '2026-03-01'
    });
    const removeCrops = vi.fn();
    const selectCropIds = vi.fn();
    const { result } = renderHook(() =>
      useLayoutCropRetirement({
        selectedCrops: [cropToRetire, cropToKeep],
        removeCrops,
        selectCropIds
      })
    );

    act(() => result.current.openThinning(cropToRetire, new Set(['k1'])));
    expect(result.current.plan).toMatchObject({
      kind: CROP_REMOVAL_PLANS.thinning,
      minEndDay: '2026-03-01',
      maxEndDay: '2026-12-06'
    });
    act(() => result.current.confirm(THINNED));

    expect(removeCrops).toHaveBeenCalledWith(['r1'], THINNED);
    expect(selectCropIds).toHaveBeenCalledWith(new Set(['k1']));
  });

  it('openThinning thins a single seed without dragging the rest of its hole', () => {
    const seedbed: PlantingBed = {
      id: 'bed-seedbed',
      name: 'Semillero',
      width: 100,
      height: 100,
      shape: { kind: 'rectangle' },
      bedType: 'seedbed'
    };
    const [first, second] = ['s1', 's2'].map((id) =>
      buildCropPlacementItem({
        id,
        bedId: seedbed.id,
        holeId: 'hole-1',
        enteredAt: '2026-03-01'
      })
    );
    const removeCrops = vi.fn();
    const { result } = renderHook(() =>
      useLayoutCropRetirement({
        selectedCrops: [first, second],
        removeCrops,
        selectCropIds: vi.fn(),
        allCrops: [first, second],
        bedsById: new Map([[seedbed.id, seedbed]])
      })
    );

    act(() => result.current.openThinning(first, new Set(['s2'])));
    expect(result.current.plan.toRemove).toEqual([first]);
    act(() => result.current.confirm(NOT_GERMINATED));

    expect(removeCrops).toHaveBeenCalledExactlyOnceWith(['s1'], NOT_GERMINATED);
  });
});
