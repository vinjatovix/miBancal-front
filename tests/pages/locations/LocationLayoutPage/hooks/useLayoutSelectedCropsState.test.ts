import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useLayoutSelectedCropsState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutSelectedCropsState';
import type {
  PlantingBed,
  UnplacedCrop
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = 'bed-1';
const placed = buildCropPlacementItem({ id: 'p1', bedId: BED_ID });
const unplaced: UnplacedCrop = omitKeys(
  buildCropPlacementItem({ id: 'u1', bedId: BED_ID, enteredAt: '2026-01-01' }),
  ['position']
);

function renderState(selected: readonly string[]) {
  const changeCropsStatus = vi.fn();
  const removeCrops = vi.fn();
  const view = renderHook(() =>
    useLayoutSelectedCropsState({
      selectedCropIds: new Set(selected),
      effectiveCropsByBed: new Map([[BED_ID, [placed]]]),
      effectiveUnplacedByBed: new Map([[BED_ID, [unplaced]]]),
      changeCropsStatus,
      removeCrops,
      selectCropIds: vi.fn(),
      bedsById: new Map<string, PlantingBed>()
    })
  );
  return { ...view, changeCropsStatus, removeCrops };
}

describe('useLayoutSelectedCropsState with unplaced crops', () => {
  it('puts a selected unplaced crop in the unplaced selection', () => {
    const { result } = renderState(['u1']);

    expect(result.current.selectedUnplacedCrops.map((c) => c.id)).toEqual([
      'u1'
    ]);
  });

  it('keeps the unplaced crop out of the placed selection', () => {
    const { result } = renderState(['u1', 'p1']);

    expect(result.current.selectedCrops.map((c) => c.id)).toEqual(['p1']);
  });

  it('changes the status of the placed crops only', () => {
    const { result, changeCropsStatus } = renderState(['u1', 'p1']);

    act(() => result.current.changeSelectedCropsStatus('dead'));

    expect(changeCropsStatus).toHaveBeenCalledWith(['p1'], 'dead');
  });

  it('gives no unplaced crop to the retirement', () => {
    const { result } = renderState(['u1']);

    expect(result.current.retirement.canRetire).toBe(false);
  });
});
