import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useLayoutPlantingHistory,
  type PlantingDraftOps
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingHistory';
import { computeDuplicatePlacements } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { useLayoutPlantingDraft } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = 'bed-1';

const serverCrop = buildCropPlacementItem({
  id: 'crop-1',
  bedId: BED_ID,
  position: { x: 50, y: 50 }
});

const secondServerCrop = buildCropPlacementItem({
  id: 'crop-2',
  bedId: BED_ID,
  position: { x: 80, y: 80 }
});

function buildDraft(): PlantingDraftOps {
  return {
    addCrop: vi.fn(() => 'new-1'),
    addCrops: vi.fn(() => ['new-1']),
    moveCrop: vi.fn(),
    moveCrops: vi.fn(),
    removeCrops: vi.fn(),
    restoreCrops: vi.fn(),
    setCropStatuses: vi.fn()
  };
}

function setup(crops: readonly CropPlacementItem[] = [serverCrop]) {
  const draft = buildDraft();
  const effective = new Map([[BED_ID, crops]]);
  const view = renderHook(() => useLayoutPlantingHistory(draft, effective));
  return { ...view, draft };
}

describe('useLayoutPlantingHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('tracks a planting action and undoes it by removing the created crops', () => {
    const { result, draft } = setup();
    act(() =>
      result.current.addCrops([
        {
          bedId: BED_ID,
          plantId: 'plant-1',
          commonName: 'Lechuga',
          vitalRadius: 20,
          position: { x: 10, y: 10 }
        }
      ])
    );
    expect(draft.addCrops).toHaveBeenCalledTimes(1);
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(draft.removeCrops).toHaveBeenCalledWith(['new-1']);
    expect(result.current.canUndo).toBe(false);
  });

  it('tracks a move and undoes it back to the original position', () => {
    const { result, draft } = setup();
    act(() => result.current.moveCrop('crop-1', { x: 70, y: 70 }));
    expect(draft.moveCrop).toHaveBeenLastCalledWith('crop-1', { x: 70, y: 70 });

    act(() => result.current.undo());
    expect(draft.moveCrop).toHaveBeenLastCalledWith('crop-1', { x: 50, y: 50 });
  });

  it('does not record a move that keeps the same position', () => {
    const { result } = setup();
    act(() => result.current.moveCrop('crop-1', { x: 50, y: 50 }));
    expect(result.current.canUndo).toBe(false);
  });

  it('records a group move as one undoable step per displaced crop', () => {
    const { result, draft } = setup([serverCrop, secondServerCrop]);
    act(() =>
      result.current.moveCrops([
        { id: 'crop-1', position: { x: 60, y: 60 } },
        { id: 'crop-2', position: { x: 90, y: 90 } }
      ])
    );
    expect(draft.moveCrops).toHaveBeenCalledTimes(1);
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(draft.moveCrop).toHaveBeenLastCalledWith('crop-2', { x: 80, y: 80 });
    act(() => result.current.undo());
    expect(draft.moveCrop).toHaveBeenLastCalledWith('crop-1', { x: 50, y: 50 });
    expect(result.current.canUndo).toBe(false);
  });

  it('does not record a group move when no crop changes position', () => {
    const { result } = setup([serverCrop, secondServerCrop]);
    act(() =>
      result.current.moveCrops([
        { id: 'crop-1', position: { x: 50, y: 50 } },
        { id: 'crop-2', position: { x: 80, y: 80 } }
      ])
    );
    expect(result.current.canUndo).toBe(false);
  });

  it('tracks a removal and undoes it by restoring the crops', () => {
    const { result, draft } = setup();
    act(() => result.current.removeCrops(['crop-1']));
    expect(draft.removeCrops).toHaveBeenCalledWith(['crop-1']);

    act(() => result.current.undo());
    expect(draft.restoreCrops).toHaveBeenCalledWith([serverCrop]);
  });

  it('clears the stack without reverting', () => {
    const { result, draft } = setup();
    act(() => result.current.removeCrops(['crop-1']));

    act(() => result.current.clear());

    expect(result.current.canUndo).toBe(false);
    expect(draft.restoreCrops).not.toHaveBeenCalled();
  });

  it('resets the stack without reverting', () => {
    const { result, draft } = setup();
    act(() => result.current.removeCrops(['crop-1']));

    act(() => result.current.reset());

    expect(result.current.canUndo).toBe(false);
    expect(draft.restoreCrops).not.toHaveBeenCalled();
  });
});

describe('useLayoutPlantingHistory wired to the real planting draft', () => {
  function cropsOf(
    map: ReadonlyMap<string, readonly CropPlacementItem[]>,
    bedId: string
  ): readonly CropPlacementItem[] {
    return map.get(bedId) ?? [];
  }

  function setupWithRealDraft(
    crops: readonly CropPlacementItem[] = [serverCrop]
  ) {
    const invalidateBeds = vi.fn(async () => {});
    const cropsByBed = new Map([[BED_ID, crops]]);
    return renderHook(() => {
      const draft = useLayoutPlantingDraft({ cropsByBed, invalidateBeds });
      const history = useLayoutPlantingHistory(
        draft,
        draft.effectiveCropsByBed
      );
      return { draft, history };
    });
  }

  it('removes a planted crop from the effective map when undone', () => {
    const { result } = setupWithRealDraft();

    act(() =>
      result.current.history.addCrop({
        bedId: BED_ID,
        plantId: 'plant-1',
        commonName: 'Lechuga',
        vitalRadius: 20,
        position: { x: 10, y: 10 }
      })
    );
    expect(
      cropsOf(result.current.draft.effectiveCropsByBed, BED_ID)
    ).toHaveLength(2);

    act(() => result.current.history.undo());

    const remaining = cropsOf(result.current.draft.effectiveCropsByBed, BED_ID);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe('crop-1');
    expect(result.current.draft.hasChanges).toBe(false);
    expect(result.current.history.canUndo).toBe(false);
  });

  it('restores the original position of a moved crop when undone', () => {
    const { result } = setupWithRealDraft();

    act(() => result.current.history.moveCrop('crop-1', { x: 70, y: 70 }));
    expect(
      cropsOf(result.current.draft.effectiveCropsByBed, BED_ID)[0].position
    ).toEqual({ x: 70, y: 70 });

    act(() => result.current.history.undo());

    const reverted = cropsOf(
      result.current.draft.effectiveCropsByBed,
      BED_ID
    )[0];
    expect(reverted.position).toEqual({ x: 50, y: 50 });
    expect(reverted.hasMoved).toBeUndefined();
    expect(result.current.draft.hasChanges).toBe(false);
  });

  it('brings back a removed server crop into the effective map when undone', () => {
    const { result } = setupWithRealDraft();

    act(() => result.current.history.removeCrops(['crop-1']));
    expect(
      cropsOf(result.current.draft.effectiveCropsByBed, BED_ID)
    ).toHaveLength(0);

    act(() => result.current.history.undo());

    const restored = cropsOf(result.current.draft.effectiveCropsByBed, BED_ID);
    expect(restored).toHaveLength(1);
    expect(restored[0].id).toBe('crop-1');
    expect(result.current.draft.hasChanges).toBe(false);
  });

  it('recovers a pending status when undoing the removal of the crop', () => {
    const { result } = setupWithRealDraft();
    act(() =>
      result.current.history.changeCropsStatus(['crop-1'], 'harvested')
    );
    act(() => result.current.history.removeCrops(['crop-1']));

    act(() => result.current.history.undo());

    const restored = cropsOf(result.current.draft.effectiveCropsByBed, BED_ID);
    expect(restored[0].growthStatus).toBe('harvested');
    expect(result.current.draft.pendingCount).toBe(1);
  });

  it.each(['harvested', 'dead'] as const)(
    'duplicates a %s crop as a planted copy',
    (growthStatus) => {
      const finalCrop = buildCropPlacementItem({
        id: 'crop-1',
        bedId: BED_ID,
        position: { x: 50, y: 50 },
        vitalRadius: 10,
        growthStatus
      });
      const { result } = setupWithRealDraft([finalCrop]);
      const placements = computeDuplicatePlacements(
        [finalCrop],
        { width: 200, height: 200 },
        [finalCrop]
      );

      act(() => {
        result.current.history.addCrops(placements);
      });

      const copy = cropsOf(
        result.current.draft.effectiveCropsByBed,
        BED_ID
      ).find((crop) => crop.id !== 'crop-1');
      expect(copy?.growthStatus).toBe('planted');
    }
  );

  it('undoes and redoes living status changes and moves of the same crop in order', () => {
    const { result } = setupWithRealDraft();
    const tomato = () =>
      cropsOf(result.current.draft.effectiveCropsByBed, BED_ID)[0];

    act(() => result.current.history.changeCropsStatus(['crop-1'], 'growing'));
    act(() => result.current.history.moveCrop('crop-1', { x: 70, y: 70 }));
    act(() => result.current.history.changeCropsStatus(['crop-1'], 'seeded'));
    expect(result.current.draft.pendingCount).toBe(2);

    act(() => result.current.history.undo());
    expect(tomato().growthStatus).toBe('growing');
    expect(tomato().position).toEqual({ x: 70, y: 70 });

    act(() => result.current.history.undo());
    expect(tomato().position).toEqual({ x: 50, y: 50 });
    expect(tomato().growthStatus).toBe('growing');

    act(() => result.current.history.undo());
    expect(tomato().growthStatus).toBe('planted');
    expect(result.current.draft.hasChanges).toBe(false);

    act(() => result.current.history.redo());
    act(() => result.current.history.redo());
    act(() => result.current.history.redo());
    expect(tomato().growthStatus).toBe('seeded');
    expect(tomato().position).toEqual({ x: 70, y: 70 });
    expect(result.current.draft.pendingCount).toBe(2);
  });

  it('changes several crops in one step and undoes them back to their own status', () => {
    const { result } = setupWithRealDraft([
      serverCrop,
      { ...secondServerCrop, growthStatus: 'growing' }
    ]);
    const statuses = () =>
      cropsOf(result.current.draft.effectiveCropsByBed, BED_ID).map(
        (crop) => crop.growthStatus
      );

    act(() =>
      result.current.history.changeCropsStatus(['crop-1', 'crop-2'], 'dead')
    );
    expect(statuses()).toEqual(['dead', 'dead']);
    expect(result.current.draft.pendingCount).toBe(2);

    act(() => result.current.history.undo());
    expect(statuses()).toEqual(['planted', 'growing']);
    expect(result.current.history.canUndo).toBe(false);

    act(() => result.current.history.redo());
    expect(statuses()).toEqual(['dead', 'dead']);
  });

  it('skips the crops that already have the status or an unknown one', () => {
    const { result } = setupWithRealDraft([
      { ...serverCrop, growthStatus: 'dead' },
      { ...secondServerCrop, growthStatus: 'unknown' }
    ]);

    act(() =>
      result.current.history.changeCropsStatus(['crop-1', 'crop-2'], 'dead')
    );

    expect(result.current.draft.hasChanges).toBe(false);
    expect(result.current.history.canUndo).toBe(false);
  });
});
