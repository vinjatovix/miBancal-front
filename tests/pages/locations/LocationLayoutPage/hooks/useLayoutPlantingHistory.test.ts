import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useLayoutPlantingHistory,
  type LayoutPlantingHistory,
  type PlantingDraftOps
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingHistory';
import { evaluateStoredPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { computeDuplicatePlacements } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutDuplicatePlacements';
import { batchRemovePlantInstances } from '../../../../../src/services/plantInstances.service';
import { useLayoutPlantingDraft } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import { MISTAKE_REMOVAL } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import type {
  CropPlacementItem,
  CropRemoval
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropToCorrect } from '../../../../fixtures/plantInstances/buildCropCorrection';
import { omitKeys } from '../../../../fixtures/omitKeys';
import {
  buildCropPlacementItem,
  buildLayoutCreateInput
} from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
  batchRemovePlantInstances: vi.fn().mockResolvedValue(undefined),
  batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] })
}));

const BED_ID = 'bed-1';
const HARVESTED: CropRemoval = { reason: 'harvested', endedAt: '2026-12-06' };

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
        buildLayoutCreateInput({
          bedId: BED_ID,
          plantId: 'plant-1',
          position: { x: 10, y: 10 }
        })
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
    act(() =>
      result.current.moveCrops([{ id: 'crop-1', position: { x: 70, y: 70 } }])
    );
    expect(draft.moveCrops).toHaveBeenLastCalledWith([
      { id: 'crop-1', position: { x: 70, y: 70 } }
    ]);

    act(() => result.current.undo());
    expect(draft.moveCrop).toHaveBeenLastCalledWith('crop-1', { x: 50, y: 50 });
  });

  it('does not record a move that keeps the same position', () => {
    const { result } = setup();
    act(() =>
      result.current.moveCrops([{ id: 'crop-1', position: { x: 50, y: 50 } }])
    );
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

  it('moveHole pushes a move-crops action and undoing it reverts all seeds at once', () => {
    const { result, draft } = setup([serverCrop, secondServerCrop]);
    act(() =>
      result.current.moveHole([
        { id: 'crop-1', position: { x: 60, y: 60 } },
        { id: 'crop-2', position: { x: 90, y: 90 } }
      ])
    );
    expect(draft.moveCrops).toHaveBeenCalledTimes(1);
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(draft.moveCrop).toHaveBeenCalledWith('crop-1', { x: 50, y: 50 });
    expect(draft.moveCrop).toHaveBeenCalledWith('crop-2', { x: 80, y: 80 });
    expect(result.current.canUndo).toBe(false);
  });

  it('tracks a removal and undoes it by restoring the crops', () => {
    const { result, draft } = setup();
    act(() => result.current.removeCrops(['crop-1']));
    expect(draft.removeCrops).toHaveBeenCalledWith(['crop-1'], MISTAKE_REMOVAL);

    act(() => result.current.undo());
    expect(draft.restoreCrops).toHaveBeenCalledWith([serverCrop]);
  });

  it('records a retirement of several crops as one action and redoes it with the same reason', () => {
    const { result, draft } = setup([serverCrop, secondServerCrop]);
    act(() => result.current.removeCrops(['crop-1', 'crop-2'], HARVESTED));
    expect(draft.removeCrops).toHaveBeenCalledWith(
      ['crop-1', 'crop-2'],
      HARVESTED
    );

    act(() => result.current.undo());
    expect(draft.restoreCrops).toHaveBeenCalledTimes(1);
    expect(draft.restoreCrops).toHaveBeenCalledWith([
      serverCrop,
      secondServerCrop
    ]);
    expect(result.current.canUndo).toBe(false);

    act(() => result.current.redo());
    expect(draft.removeCrops).toHaveBeenLastCalledWith(
      ['crop-1', 'crop-2'],
      HARVESTED
    );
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
      const draft = useLayoutPlantingDraft({
        cropsByBed,
        invalidateBeds,
        today: '2026-12-25'
      });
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
      result.current.history.addCrops([
        buildLayoutCreateInput({
          bedId: BED_ID,
          plantId: 'plant-1',
          position: { x: 10, y: 10 }
        })
      ])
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

    act(() =>
      result.current.history.moveCrops([
        { id: 'crop-1', position: { x: 70, y: 70 } }
      ])
    );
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

  it('brings back a moved and removed crop at its moved position when undone', () => {
    const { result } = setupWithRealDraft();
    act(() =>
      result.current.history.moveCrops([
        { id: 'crop-1', position: { x: 70, y: 70 } }
      ])
    );
    act(() => result.current.history.removeCrops(['crop-1']));

    act(() => result.current.history.undo());

    const restored = cropsOf(result.current.draft.effectiveCropsByBed, BED_ID);
    expect(restored[0].position).toEqual({ x: 70, y: 70 });
    expect(result.current.draft.pendingCount).toBe(1);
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
        { id: 'bed-1', width: 200, height: 200, shape: { kind: 'rectangle' } },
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
    act(() =>
      result.current.history.moveCrops([
        { id: 'crop-1', position: { x: 70, y: 70 } }
      ])
    );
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

  describe('retiring crops at the end of their cycle', () => {
    const NEW_CROP_INPUT = buildLayoutCreateInput({
      bedId: BED_ID,
      plantId: 'plant-9',
      position: { x: 150, y: 150 }
    });

    it('undoes a mixed retirement in one step, bringing back saved and new crops', () => {
      const { result } = setupWithRealDraft([serverCrop, secondServerCrop]);
      act(() =>
        result.current.history.moveCrops([
          { id: 'crop-1', position: { x: 60, y: 60 } }
        ])
      );
      act(() =>
        result.current.history.changeCropsStatus(['crop-2'], 'harvested')
      );
      let newId = '';
      act(() => {
        [newId] = result.current.history.addCrops([NEW_CROP_INPUT]);
      });
      expect(result.current.draft.pendingCount).toBe(3);

      act(() =>
        result.current.history.removeCrops(
          ['crop-1', 'crop-2', newId],
          HARVESTED
        )
      );
      expect(
        cropsOf(result.current.draft.effectiveCropsByBed, BED_ID)
      ).toHaveLength(0);
      expect(result.current.draft.pendingCount).toBe(2);

      act(() => result.current.history.undo());

      const restored = cropsOf(
        result.current.draft.effectiveCropsByBed,
        BED_ID
      );
      expect(restored).toHaveLength(3);
      expect(new Set(restored.map((crop) => crop.id))).toEqual(
        new Set(['crop-1', 'crop-2', newId])
      );
      expect(restored.find((crop) => crop.id === 'crop-1')?.position).toEqual({
        x: 60,
        y: 60
      });
      expect(restored.find((crop) => crop.id === 'crop-2')?.growthStatus).toBe(
        'harvested'
      );
      expect(result.current.draft.pendingCount).toBe(3);
    });

    it('recovers a pending harvested status after undoing a retirement as dead', () => {
      const { result } = setupWithRealDraft();
      act(() =>
        result.current.history.changeCropsStatus(['crop-1'], 'harvested')
      );

      act(() =>
        result.current.history.removeCrops(['crop-1'], {
          reason: 'dead',
          endedAt: '2026-12-01'
        })
      );
      act(() => result.current.history.undo());

      const restored = cropsOf(
        result.current.draft.effectiveCropsByBed,
        BED_ID
      );
      expect(restored[0].growthStatus).toBe('harvested');
      expect(result.current.draft.pendingCount).toBe(1);
    });

    it('redoes a retirement with the same reason and end day', async () => {
      const { result } = setupWithRealDraft([serverCrop, secondServerCrop]);
      act(() =>
        result.current.history.removeCrops(['crop-1', 'crop-2'], HARVESTED)
      );
      act(() => result.current.history.undo());
      act(() => result.current.history.redo());

      await act(async () => {
        await result.current.draft.save();
      });

      expect(vi.mocked(batchRemovePlantInstances)).toHaveBeenCalledWith({
        items: [
          {
            id: 'crop-1',
            version: serverCrop.version,
            reason: 'harvested',
            endedAt: '2026-12-06'
          },
          {
            id: 'crop-2',
            version: secondServerCrop.version,
            reason: 'harvested',
            endedAt: '2026-12-06'
          }
        ]
      });
    });

    it('frees the space of a retired crop for a new one', () => {
      const { result } = setupWithRealDraft();
      const placeOnRetiredSpot = () =>
        evaluateStoredPlacement(
          {
            id: 'bed-1',
            width: 200,
            height: 200,
            shape: { kind: 'rectangle' }
          },
          serverCrop.position,
          serverCrop.vitalRadius,
          cropsOf(result.current.draft.effectiveCropsByBed, BED_ID)
        );
      expect(placeOnRetiredSpot().hasCollision).toBe(true);

      act(() => result.current.history.removeCrops(['crop-1'], HARVESTED));

      expect(placeOnRetiredSpot().hasCollision).toBe(false);
    });
  });
});

describe('useLayoutPlantingHistory with unplaced crops', () => {
  const unplaced = omitKeys(
    buildCropPlacementItem({
      id: 'u1',
      bedId: BED_ID,
      growthStatus: 'growing'
    }),
    ['position']
  );

  function setupUnplaced() {
    const invalidateBeds = vi.fn(async () => {});
    const cropsByBed = new Map([[BED_ID, [] as CropPlacementItem[]]]);
    const unplacedByBed = new Map([[BED_ID, [unplaced]]]);
    return renderHook(() => {
      const draft = useLayoutPlantingDraft({
        today: '2026-12-25',
        cropsByBed,
        unplacedByBed,
        invalidateBeds
      });
      const history = useLayoutPlantingHistory(
        draft,
        draft.effectiveCropsByBed,
        draft.effectiveUnplacedByBed
      );
      return { draft, history };
    });
  }

  it('removes an unplaced crop and stacks the removal', () => {
    const { result } = setupUnplaced();

    act(() => result.current.history.removeCrops(['u1']));

    expect(result.current.draft.effectiveUnplacedByBed.get(BED_ID)).toEqual([]);
    expect(result.current.history.canUndo).toBe(true);
  });

  it('brings a removed unplaced crop back to its list on undo', () => {
    const { result } = setupUnplaced();
    act(() => result.current.history.removeCrops(['u1']));

    act(() => result.current.history.undo());

    expect(result.current.draft.effectiveUnplacedByBed.get(BED_ID)).toEqual([
      expect.objectContaining({ id: 'u1' })
    ]);
    expect(result.current.draft.hasChanges).toBe(false);
  });

  it('changes the status of an unplaced crop and stacks the change', () => {
    const { result } = setupUnplaced();

    act(() => result.current.history.changeCropsStatus(['u1'], 'dead'));

    expect(result.current.draft.effectiveUnplacedByBed.get(BED_ID)).toEqual([
      expect.objectContaining({ id: 'u1', growthStatus: 'dead' })
    ]);
    expect(result.current.history.canUndo).toBe(true);
  });
});

const LOCKED_OPERATIONS: readonly [
  string,
  (history: LayoutPlantingHistory) => void
][] = [
  [
    'planting',
    (history) =>
      expect(
        history.addCrops([buildLayoutCreateInput({ bedId: BED_ID })])
      ).toEqual([])
  ],
  [
    'moving crops',
    (history) => history.moveCrops([{ id: 'crop-1', position: { x: 9, y: 9 } }])
  ],
  [
    'moving a hole',
    (history) => history.moveHole([{ id: 'crop-1', position: { x: 9, y: 9 } }])
  ],
  [
    'placing unplaced crops',
    (history) =>
      history.placeUnplaced([{ cropId: 'crop-1', position: { x: 9, y: 9 } }])
  ],
  ['removing crops', (history) => history.removeCrops(['crop-1'])],
  [
    'changing the status',
    (history) => history.changeCropsStatus(['crop-1'], 'harvested')
  ],
  [
    'correcting crops',
    (history) =>
      history.correctCrops([buildCropToCorrect({ cropId: 'crop-1' })])
  ],
  ['undoing', (history) => history.undo()],
  ['redoing', (history) => history.redo()]
];

describe('useLayoutPlantingHistory - locked plan', () => {
  function setupWithHistory() {
    const draft = { ...buildDraft(), correctCrops: vi.fn() };
    const effective = new Map([[BED_ID, [serverCrop]]]);
    let locked = false;
    const view = renderHook(() =>
      useLayoutPlantingHistory(draft, effective, undefined, () => locked)
    );
    act(() => {
      view.result.current.removeCrops(['crop-1']);
      view.result.current.changeCropsStatus(['crop-1'], 'dead');
      view.result.current.undo();
    });
    vi.clearAllMocks();
    return {
      ...view,
      draft,
      lock: () => {
        locked = true;
      }
    };
  }

  it.each(LOCKED_OPERATIONS)(
    'changes neither the draft nor the history when %s',
    (_name, operate) => {
      const { result, draft, lock } = setupWithHistory();
      lock();

      act(() => operate(result.current));

      for (const operation of Object.values(draft))
        expect(operation).not.toHaveBeenCalled();
      expect(result.current.canUndo).toBe(true);
      expect(result.current.canRedo).toBe(true);
    }
  );
});
