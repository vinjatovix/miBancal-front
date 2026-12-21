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

  it('joins placed and unplaced crops in the action crops', () => {
    const { result } = renderState(['u1', 'p1']);

    expect(result.current.actionCrops.map((c) => c.id)).toEqual(['p1', 'u1']);
  });

  it('changes the status of every action crop', () => {
    const { result, changeCropsStatus } = renderState(['u1', 'p1']);

    act(() => result.current.changeSelectedCropsStatus('dead'));

    expect(changeCropsStatus).toHaveBeenCalledWith(['p1', 'u1'], 'dead');
  });

  it('gives the action crops to the retirement', () => {
    const { result } = renderState(['u1']);

    expect(result.current.retirement.plan).toEqual(
      expect.objectContaining({
        retirable: [expect.objectContaining({ id: 'u1' })]
      })
    );
  });

  it('blocks the duplicate only with an unplaced crop selected', () => {
    expect(renderState(['u1']).result.current.duplicateBlockedReason).toBe(
      'Coloca los cultivos sin sitio antes de duplicarlos'
    );
    expect(
      renderState(['p1']).result.current.duplicateBlockedReason
    ).toBeUndefined();
  });
});
