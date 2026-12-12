import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { SaveConflictMark } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import { useLayoutSaveConflict } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutSaveConflict';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;

const BED_A = 'bed-a';
const BED_B = 'bed-b';

const offending = buildCropPlacementItem({
  id: 'new-1',
  bedId: BED_A,
  position: { x: 10, y: 10 },
  growthStatus: 'planted',
  isNew: true
});
const colliding = buildCropPlacementItem({
  id: 'srv-1',
  bedId: BED_A,
  position: { x: 20, y: 10 }
});
const other = buildCropPlacementItem({ id: 'srv-2', bedId: BED_B });

const mark: SaveConflictMark = {
  cropId: 'new-1',
  position: { x: 10, y: 10 },
  growthStatus: 'planted',
  collidingCropId: 'srv-1'
};

function buildMap(crops: readonly CropPlacementItem[]): CropsByBed {
  const map = new Map<string, CropPlacementItem[]>();
  for (const crop of crops) {
    map.set(crop.bedId, [...(map.get(crop.bedId) ?? []), crop]);
  }
  return map;
}

function renderConflict(initial: CropsByBed) {
  return renderHook(({ crops }) => useLayoutSaveConflict(crops), {
    initialProps: { crops: initial }
  });
}

function conflictOf(map: CropsByBed, id: string) {
  for (const crops of map.values()) {
    const crop = crops.find((candidate) => candidate.id === id);
    if (crop) return crop.saveConflict;
  }
  return 'missing';
}

describe('useLayoutSaveConflict', () => {
  it('returns the same map without a mark', () => {
    const crops = buildMap([offending, colliding, other]);
    const { result } = renderConflict(crops);

    expect(result.current.markedCropsByBed).toBe(crops);
  });

  it('marks the offending and colliding crops after a report', () => {
    const crops = buildMap([offending, colliding, other]);
    const { result } = renderConflict(crops);

    act(() => result.current.report(mark));

    const marked = result.current.markedCropsByBed;
    expect(conflictOf(marked, 'new-1')).toBe('offending');
    expect(conflictOf(marked, 'srv-1')).toBe('colliding');
    expect(conflictOf(marked, 'srv-2')).toBeUndefined();
    expect(marked.get(BED_B)).toBe(crops.get(BED_B));
    expect(crops.get(BED_A)?.every((crop) => !crop.saveConflict)).toBe(true);
  });

  it.each([
    ['moves', [{ ...offending, position: { x: 11, y: 10 } }, colliding]],
    ['changes status', [{ ...offending, growthStatus: 'dead' }, colliding]],
    ['disappears', [colliding]]
  ] as const)(
    'hides the mark when the offending crop %s',
    (_label, nextCrops) => {
      const { result, rerender } = renderConflict(
        buildMap([offending, colliding])
      );
      act(() => result.current.report(mark));

      const next = buildMap(nextCrops);
      rerender({ crops: next });

      expect(result.current.markedCropsByBed).toBe(next);
    }
  );

  it('marks only the offending crop when the colliding one is missing', () => {
    const { result } = renderConflict(buildMap([offending, other]));

    act(() => result.current.report(mark));

    expect(conflictOf(result.current.markedCropsByBed, 'new-1')).toBe(
      'offending'
    );
    expect(
      conflictOf(result.current.markedCropsByBed, 'srv-2')
    ).toBeUndefined();
  });

  it.each([
    [
      'clear',
      (conflict: ReturnType<typeof useLayoutSaveConflict>) => conflict.clear()
    ],
    [
      'a null report',
      (conflict: ReturnType<typeof useLayoutSaveConflict>) =>
        conflict.report(null)
    ]
  ] as const)('removes the mark on %s', (_label, unmark) => {
    const crops = buildMap([offending, colliding]);
    const { result } = renderConflict(crops);
    act(() => result.current.report(mark));

    act(() => unmark(result.current));

    expect(result.current.markedCropsByBed).toBe(crops);
  });
});
