import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LayoutSaveResult } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import { useLayoutPlantingDraft } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';
import type { CropGrowthStatus } from '../../../../../src/types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildSpatialConflictError } from '../../../../fixtures/plantInstances/buildSpatialConflictError';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);
const mockedBatchRemove = vi.mocked(batchRemovePlantInstances);
const mockedBatchUpdate = vi.mocked(batchUpdatePlantInstances);

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';

type DraftResult = ReturnType<typeof useLayoutPlantingDraft>;

function buildServer(
  crops: readonly CropPlacementItem[]
): ReadonlyMap<string, readonly CropPlacementItem[]> {
  return new Map([[BED_ID, crops]]);
}

function renderDraft(
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  invalidateBeds = vi.fn().mockResolvedValue(undefined)
) {
  const view = renderHook(() =>
    useLayoutPlantingDraft({ cropsByBed, invalidateBeds })
  );
  return { ...view, invalidateBeds };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useLayoutPlantingDraft', () => {
  it('stages new crops locally without calling the API', () => {
    const { result } = renderDraft(buildServer([]));

    act(() => {
      result.current.addCrop({
        bedId: BED_ID,
        plantId: 'plant-1',
        commonName: 'Lechuga',
        vitalRadius: 20,
        position: { x: 10, y: 10 }
      });
    });

    expect(result.current.hasChanges).toBe(true);
    expect(result.current.pendingCount).toBe(1);
    expect(result.current.effectiveCropsByBed.get(BED_ID)).toHaveLength(1);
    expect(mockedBatchPlace).not.toHaveBeenCalled();
  });

  it('overlays moves and deletions on the server crops without persisting', () => {
    const crop = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      position: { x: 50, y: 50 }
    });
    const { result } = renderDraft(buildServer([crop]));

    act(() => result.current.moveCrop('c1', { x: 70, y: 70 }));
    expect(
      result.current.effectiveCropsByBed.get(BED_ID)?.[0].position
    ).toEqual({ x: 70, y: 70 });

    act(() => result.current.removeCrops(['c1']));
    expect(result.current.effectiveCropsByBed.get(BED_ID)).toHaveLength(0);
    expect(result.current.pendingCount).toBe(1);
    expect(mockedBatchUpdate).not.toHaveBeenCalled();
    expect(mockedBatchRemove).not.toHaveBeenCalled();
  });

  it('restores a deleted server crop so it reappears without pending changes', () => {
    const crop = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      position: { x: 50, y: 50 }
    });
    const { result } = renderDraft(buildServer([crop]));

    act(() => result.current.removeCrops(['c1']));
    expect(result.current.effectiveCropsByBed.get(BED_ID)).toHaveLength(0);

    act(() => result.current.restoreCrops([crop]));
    expect(result.current.effectiveCropsByBed.get(BED_ID)).toHaveLength(1);
    expect(result.current.pendingCount).toBe(0);
  });

  it('restores the moved position when undoing a removal of a moved saved crop', () => {
    const crop = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      position: { x: 50, y: 50 }
    });
    const { result } = renderDraft(buildServer([crop]));
    act(() => result.current.moveCrop('c1', { x: 70, y: 70 }));
    const movedSnapshot = result.current.effectiveCropsByBed.get(BED_ID)?.[0];
    if (!movedSnapshot) throw new Error('crop not found');

    act(() => result.current.removeCrops(['c1']));
    act(() => result.current.restoreCrops([movedSnapshot]));

    const restored = result.current.effectiveCropsByBed.get(BED_ID)?.[0];
    expect(restored?.position).toEqual({ x: 70, y: 70 });
    expect(restored?.hasMoved).toBe(true);
    expect(result.current.pendingCount).toBe(1);
  });

  it('keeps no pending move when restoring a saved crop at its server position', () => {
    const crop = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      position: { x: 50, y: 50 }
    });
    const { result } = renderDraft(buildServer([crop]));
    act(() => result.current.moveCrop('c1', { x: 70, y: 70 }));
    act(() => result.current.removeCrops(['c1']));

    act(() => result.current.restoreCrops([crop]));

    const restored = result.current.effectiveCropsByBed.get(BED_ID)?.[0];
    expect(restored?.position).toEqual({ x: 50, y: 50 });
    expect(result.current.pendingCount).toBe(0);
  });

  it('drops the pending move when a server crop returns to its original position', () => {
    const crop = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      position: { x: 50, y: 50 }
    });
    const { result } = renderDraft(buildServer([crop]));

    act(() => result.current.moveCrop('c1', { x: 70, y: 70 }));
    expect(result.current.pendingCount).toBe(1);

    act(() => result.current.moveCrop('c1', { x: 50, y: 50 }));

    const reverted = result.current.effectiveCropsByBed.get(BED_ID)?.[0];
    expect(reverted?.position).toEqual({ x: 50, y: 50 });
    expect(reverted?.hasMoved).toBeUndefined();
    expect(result.current.pendingCount).toBe(0);
  });

  it('restores a removed newly-created crop keeping its id', () => {
    const { result } = renderDraft(buildServer([]));

    let createdId = '';
    act(() => {
      createdId = result.current.addCrop({
        bedId: BED_ID,
        plantId: 'plant-1',
        commonName: 'Lechuga',
        vitalRadius: 20,
        position: { x: 10, y: 10 }
      });
    });
    const created = result.current.effectiveCropsByBed
      .get(BED_ID)
      ?.find((item) => item.id === createdId);

    act(() => result.current.removeCrops([createdId]));
    expect(result.current.effectiveCropsByBed.get(BED_ID)).toHaveLength(0);

    act(() => result.current.restoreCrops(created ? [created] : []));
    const restored = result.current.effectiveCropsByBed.get(BED_ID);
    expect(restored).toHaveLength(1);
    expect(restored?.[0].id).toBe(createdId);
  });

  it('drops a staged creation entirely when it is deleted before saving', () => {
    const { result } = renderDraft(buildServer([]));

    let createdId = '';
    act(() => {
      createdId = result.current.addCrop({
        bedId: BED_ID,
        plantId: 'plant-1',
        commonName: 'Lechuga',
        vitalRadius: 20,
        position: { x: 10, y: 10 }
      });
    });
    act(() => result.current.removeCrops([createdId]));

    expect(result.current.hasChanges).toBe(false);
    expect(result.current.pendingCount).toBe(0);
  });

  it('persists creations, updates and deletions on save then clears the overlay', async () => {
    const existing = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      version: 3,
      position: { x: 50, y: 50 }
    });
    const toDelete = buildCropPlacementItem({
      id: 'c2',
      bedId: BED_ID,
      version: 5,
      position: { x: 10, y: 10 }
    });
    mockedBatchPlace.mockResolvedValue({ data: [] });
    mockedBatchUpdate.mockResolvedValue({ data: [] });
    mockedBatchRemove.mockResolvedValue(undefined);

    const { result, invalidateBeds } = renderDraft(
      buildServer([existing, toDelete])
    );

    act(() => {
      result.current.addCrop({
        bedId: BED_ID,
        plantId: 'np',
        commonName: 'Nueva',
        vitalRadius: 20,
        position: { x: 80, y: 80 }
      });
    });
    act(() => result.current.moveCrop('c1', { x: 60, y: 60 }));
    act(() => result.current.removeCrops(['c2']));

    let status: LayoutSaveResult | undefined;
    await act(async () => {
      status = await result.current.save();
    });

    expect(status).toEqual({ kind: 'ok' });
    expect(mockedBatchPlace).toHaveBeenCalledWith({
      bedId: BED_ID,
      items: [
        expect.objectContaining({
          plantId: 'np',
          position: { x: 80, y: 80 },
          growthStatus: 'planted'
        })
      ]
    });
    expect(mockedBatchUpdate).toHaveBeenCalledWith({
      items: [{ id: 'c1', version: 3, position: { x: 60, y: 60 } }]
    });
    expect(mockedBatchRemove).toHaveBeenCalledWith({
      items: [{ id: 'c2', version: 5, reason: 'mistake' }]
    });
    expect(invalidateBeds).toHaveBeenCalledTimes(1);
    expect(invalidateBeds).toHaveBeenCalledWith([BED_ID]);
    expect(result.current.hasChanges).toBe(false);
  });

  it('returns a precondition failure and keeps the changes when the API rejects', async () => {
    const existing = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      version: 2
    });
    mockedBatchUpdate.mockRejectedValue(new PreconditionFailedError());

    const { result } = renderDraft(buildServer([existing]));

    act(() => result.current.moveCrop('c1', { x: 70, y: 70 }));

    let status: LayoutSaveResult | undefined;
    await act(async () => {
      status = await result.current.save();
    });

    expect(status).toEqual({ kind: 'preconditionFailed' });
    expect(result.current.hasChanges).toBe(true);
  });

  it('removes crops before moving them and moves them before planting new ones', async () => {
    const toDelete = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      version: 2,
      position: { x: 50, y: 50 }
    });
    const toMove = buildCropPlacementItem({
      id: 'c2',
      bedId: BED_ID,
      version: 4,
      position: { x: 150, y: 150 }
    });
    mockedBatchRemove.mockResolvedValue(undefined);
    mockedBatchUpdate.mockResolvedValue({ data: [] });
    mockedBatchPlace.mockResolvedValue({ data: [] });
    const { result } = renderDraft(buildServer([toDelete, toMove]));

    act(() => {
      result.current.addCrop({
        bedId: BED_ID,
        plantId: 'np',
        commonName: 'Nueva',
        vitalRadius: 20,
        position: { x: 50, y: 50 }
      });
    });
    act(() => result.current.moveCrop('c2', { x: 160, y: 160 }));
    act(() => result.current.removeCrops(['c1']));
    await act(async () => {
      await result.current.save();
    });

    const [removeOrder] = mockedBatchRemove.mock.invocationCallOrder;
    const [updateOrder] = mockedBatchUpdate.mock.invocationCallOrder;
    const [placeOrder] = mockedBatchPlace.mock.invocationCallOrder;
    expect(removeOrder).toBeLessThan(updateOrder);
    expect(updateOrder).toBeLessThan(placeOrder);
  });

  it('shows a saved creation once when the server returns it before the draft is cleared', () => {
    const { result, rerender } = renderHook(
      ({ cropsByBed }) =>
        useLayoutPlantingDraft({
          cropsByBed,
          invalidateBeds: vi.fn().mockResolvedValue(undefined)
        }),
      { initialProps: { cropsByBed: buildServer([]) } }
    );
    let createdId = '';
    act(() => {
      createdId = result.current.addCrop({
        bedId: BED_ID,
        plantId: 'np',
        commonName: 'Nueva',
        vitalRadius: 20,
        position: { x: 80, y: 80 }
      });
    });

    rerender({
      cropsByBed: buildServer([
        buildCropPlacementItem({
          id: createdId,
          bedId: BED_ID,
          plantId: 'np',
          position: { x: 80, y: 80 }
        })
      ])
    });

    const ids = result.current.effectiveCropsByBed
      .get(BED_ID)
      ?.map((crop) => crop.id);
    expect(ids).toEqual([createdId]);
  });

  it('sends a new crop with the id it got in the draft', async () => {
    mockedBatchPlace.mockResolvedValue({ data: [] });
    const { result } = renderDraft(buildServer([]));

    let createdId = '';
    act(() => {
      createdId = result.current.addCrop({
        bedId: BED_ID,
        plantId: 'np',
        commonName: 'Nueva',
        vitalRadius: 20,
        position: { x: 80, y: 80 }
      });
    });
    await act(async () => {
      await result.current.save();
    });

    expect(mockedBatchPlace).toHaveBeenCalledWith({
      bedId: BED_ID,
      items: [expect.objectContaining({ id: createdId })]
    });
  });

  describe('with changes in several beds', () => {
    const OTHER_BED_ID = '0b8a4c55-6d0e-4a1e-9f3c-7c2b9e5d1a10';
    const a1 = buildCropPlacementItem({
      id: 'a1',
      bedId: BED_ID,
      version: 1,
      position: { x: 10, y: 10 }
    });
    const a2 = buildCropPlacementItem({ id: 'a2', bedId: BED_ID, version: 2 });
    const b1 = buildCropPlacementItem({
      id: 'b1',
      bedId: OTHER_BED_ID,
      version: 3,
      position: { x: 10, y: 10 }
    });
    const b2 = buildCropPlacementItem({
      id: 'b2',
      bedId: OTHER_BED_ID,
      version: 4
    });
    const twoBeds = new Map([
      [BED_ID, [a1, a2]],
      [OTHER_BED_ID, [b1, b2]]
    ]);

    it('sends one update and one removal request per bed', async () => {
      mockedBatchUpdate.mockResolvedValue({ data: [] });
      mockedBatchRemove.mockResolvedValue(undefined);
      const { result } = renderDraft(twoBeds);

      act(() => result.current.moveCrop('a1', { x: 20, y: 20 }));
      act(() => result.current.moveCrop('b1', { x: 30, y: 30 }));
      act(() => result.current.removeCrops(['a2', 'b2']));

      let status: LayoutSaveResult | undefined;
      await act(async () => {
        status = await result.current.save();
      });

      expect(status).toEqual({ kind: 'ok' });
      expect(mockedBatchUpdate).toHaveBeenCalledTimes(2);
      expect(mockedBatchUpdate).toHaveBeenCalledWith({
        items: [{ id: 'a1', version: 1, position: { x: 20, y: 20 } }]
      });
      expect(mockedBatchUpdate).toHaveBeenCalledWith({
        items: [{ id: 'b1', version: 3, position: { x: 30, y: 30 } }]
      });
      expect(mockedBatchRemove).toHaveBeenCalledTimes(2);
      expect(mockedBatchRemove).toHaveBeenCalledWith({
        items: [{ id: 'a2', version: 2, reason: 'mistake' }]
      });
      expect(mockedBatchRemove).toHaveBeenCalledWith({
        items: [{ id: 'b2', version: 4, reason: 'mistake' }]
      });
    });

    it('keeps only the changes of the bed that failed after a partial save', async () => {
      mockedBatchUpdate
        .mockResolvedValueOnce({ data: [] })
        .mockRejectedValueOnce(new ApiError('Bad request', 400));
      const { result } = renderDraft(twoBeds);

      act(() => result.current.moveCrop('a1', { x: 20, y: 20 }));
      act(() => result.current.moveCrop('b1', { x: 30, y: 30 }));

      let status: LayoutSaveResult | undefined;
      await act(async () => {
        status = await result.current.save();
      });

      expect(status).toEqual({ kind: 'error' });
      expect(result.current.pendingCount).toBe(1);
      const remaining = result.current.effectiveCropsByBed;
      expect(remaining.get(BED_ID)?.find((crop) => crop.id === 'a1')).toEqual(
        a1
      );
      expect(
        remaining.get(OTHER_BED_ID)?.find((crop) => crop.id === 'b1')?.position
      ).toEqual({ x: 30, y: 30 });
    });

    it('keeps only the removals of the bed that failed after a partial save', async () => {
      mockedBatchRemove
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new ApiError('Bad request', 400));
      const { result } = renderDraft(twoBeds);

      act(() => result.current.removeCrops(['a2', 'b2']));

      let status: LayoutSaveResult | undefined;
      await act(async () => {
        status = await result.current.save();
      });

      expect(status).toEqual({ kind: 'error' });
      expect(result.current.pendingCount).toBe(1);
      const otherBedIds = result.current.effectiveCropsByBed
        .get(OTHER_BED_ID)
        ?.map((crop) => crop.id);
      expect(otherBedIds).toEqual(['b1']);
    });

    it('drops the creations of a saved bed so a retry does not duplicate them', async () => {
      mockedBatchPlace
        .mockResolvedValueOnce({ data: [] })
        .mockRejectedValueOnce(new ApiError('Conflict', 409));
      const { result } = renderDraft(twoBeds);

      act(() => {
        result.current.addCrops([
          {
            bedId: BED_ID,
            plantId: 'saved',
            commonName: 'Guardada',
            vitalRadius: 20,
            position: { x: 80, y: 80 }
          },
          {
            bedId: OTHER_BED_ID,
            plantId: 'rejected',
            commonName: 'Rechazada',
            vitalRadius: 20,
            position: { x: 80, y: 80 }
          }
        ]);
      });
      let status: LayoutSaveResult | undefined;
      await act(async () => {
        status = await result.current.save();
      });

      expect(status).toEqual({ kind: 'generalConflict' });
      expect(result.current.pendingCount).toBe(1);
      const plantIds = [...result.current.effectiveCropsByBed.values()]
        .flat()
        .filter((crop) => crop.isNew)
        .map((crop) => crop.plantId);
      expect(plantIds).toEqual(['rejected']);
    });
  });
});

describe('useLayoutPlantingDraft growth status changes', () => {
  function effectiveCrop(
    result: { current: ReturnType<typeof useLayoutPlantingDraft> },
    id: string
  ): CropPlacementItem | undefined {
    return result.current.effectiveCropsByBed
      .get(BED_ID)
      ?.find((crop) => crop.id === id);
  }

  it('stages a final status of a saved living crop as one pending change', () => {
    const crop = buildCropPlacementItem({ id: 'c1', bedId: BED_ID });
    const { result } = renderDraft(buildServer([crop]));

    act(() =>
      result.current.setCropStatuses([{ id: 'c1', status: 'harvested' }])
    );

    expect(result.current.pendingCount).toBe(1);
    expect(result.current.hasChanges).toBe(true);
    expect(effectiveCrop(result, 'c1')).toMatchObject({
      growthStatus: 'harvested',
      hasStatusChange: true
    });
  });

  it('changes the status of a created crop without adding a pending change', () => {
    const { result } = renderDraft(buildServer([]));
    let id = '';
    act(() => {
      id = result.current.addCrop({
        bedId: BED_ID,
        plantId: 'plant-1',
        commonName: 'Lechuga',
        vitalRadius: 20,
        position: { x: 10, y: 10 }
      });
    });

    act(() => result.current.setCropStatuses([{ id: id, status: 'growing' }]));

    expect(result.current.pendingCount).toBe(1);
    expect(effectiveCrop(result, id)?.growthStatus).toBe('growing');
  });

  it.each<[CropGrowthStatus, CropGrowthStatus]>([
    ['planted', 'growing'],
    ['dead', 'growing']
  ])(
    'stages a %s crop changed to %s and drops the change when it goes back',
    (saved, changed) => {
      const crop = buildCropPlacementItem({
        id: 'c1',
        bedId: BED_ID,
        growthStatus: saved
      });
      const { result } = renderDraft(buildServer([crop]));
      act(() =>
        result.current.setCropStatuses([{ id: 'c1', status: changed }])
      );
      expect(result.current.pendingCount).toBe(1);

      act(() => result.current.setCropStatuses([{ id: 'c1', status: saved }]));

      expect(result.current.hasChanges).toBe(false);
      expect(effectiveCrop(result, 'c1')?.growthStatus).toBe(saved);
      expect(effectiveCrop(result, 'c1')?.hasStatusChange).toBeFalsy();
    }
  );

  it('ignores status changes of a crop with an unknown status', () => {
    const crop = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      growthStatus: 'unknown'
    });
    const { result } = renderDraft(buildServer([crop]));

    act(() => result.current.setCropStatuses([{ id: 'c1', status: 'dead' }]));

    expect(result.current.pendingCount).toBe(0);
    expect(effectiveCrop(result, 'c1')?.growthStatus).toBe('unknown');
  });

  it('drops the status change of a removed crop and recovers it on restore', () => {
    const crop = buildCropPlacementItem({ id: 'c1', bedId: BED_ID });
    const { result } = renderDraft(buildServer([crop]));
    act(() =>
      result.current.setCropStatuses([{ id: 'c1', status: 'harvested' }])
    );
    const snapshot = effectiveCrop(result, 'c1');
    if (!snapshot) throw new Error('crop not found');

    act(() => result.current.removeCrops(['c1']));
    expect(result.current.pendingCount).toBe(1);

    act(() => result.current.restoreCrops([snapshot]));
    expect(result.current.pendingCount).toBe(1);
    expect(effectiveCrop(result, 'c1')?.growthStatus).toBe('harvested');
  });

  it('clears the status changes when discarding', () => {
    const crop = buildCropPlacementItem({ id: 'c1', bedId: BED_ID });
    const { result } = renderDraft(buildServer([crop]));
    act(() => result.current.setCropStatuses([{ id: 'c1', status: 'dead' }]));

    act(() => result.current.discardChanges());

    expect(result.current.pendingCount).toBe(0);
    expect(effectiveCrop(result, 'c1')?.growthStatus).toBe('planted');
  });

  it('counts a move and a status change of the same crop and saves them in one item', async () => {
    mockedBatchUpdate.mockResolvedValue({ data: [] });
    const crop = buildCropPlacementItem({
      id: 'c1',
      bedId: BED_ID,
      version: 4,
      position: { x: 50, y: 50 }
    });
    const { result } = renderDraft(buildServer([crop]));
    act(() => result.current.moveCrop('c1', { x: 70, y: 70 }));
    act(() =>
      result.current.setCropStatuses([{ id: 'c1', status: 'harvested' }])
    );
    expect(result.current.pendingCount).toBe(2);

    let saveResult: LayoutSaveResult | undefined;
    await act(async () => {
      saveResult = await result.current.save();
    });

    expect(saveResult).toEqual({ kind: 'ok' });
    expect(mockedBatchUpdate).toHaveBeenCalledTimes(1);
    expect(mockedBatchUpdate.mock.calls[0][0]).toStrictEqual({
      items: [
        {
          id: 'c1',
          version: 4,
          position: { x: 70, y: 70 },
          growthStatus: 'harvested'
        }
      ]
    });
    expect(result.current.pendingCount).toBe(0);
  });
});

describe('useLayoutPlantingDraft status changes rejected by the server', () => {
  const tomato = buildCropPlacementItem({
    id: 'c1',
    bedId: BED_ID,
    version: 1,
    position: { x: 20, y: 20 }
  });
  const lettuce = buildCropPlacementItem({
    id: 'c2',
    bedId: BED_ID,
    version: 1,
    position: { x: 80, y: 20 }
  });
  const basil = buildCropPlacementItem({
    id: 'c3',
    bedId: BED_ID,
    version: 1,
    position: { x: 140, y: 20 },
    growthStatus: 'seeded'
  });

  function concurrentModification(): ApiError {
    const payload = buildSpatialConflictError({
      conflictType: 'concurrentModification',
      bedId: BED_ID
    });
    return new ApiError(payload.message, 409, payload.errors);
  }

  function renderReloadableDraft() {
    const invalidateBeds = vi.fn().mockResolvedValue(undefined);
    const view = renderHook(
      ({ cropsByBed }) =>
        useLayoutPlantingDraft({ cropsByBed, invalidateBeds }),
      { initialProps: { cropsByBed: buildServer([tomato, lettuce, basil]) } }
    );
    act(() =>
      view.result.current.setCropStatuses([{ id: 'c1', status: 'growing' }])
    );
    act(() => view.result.current.moveCrop('c2', { x: 90, y: 30 }));
    act(() =>
      view.result.current.setCropStatuses([{ id: 'c3', status: 'growing' }])
    );
    return { ...view, invalidateBeds };
  }

  async function saveDraft(result: {
    current: ReturnType<typeof useLayoutPlantingDraft>;
  }): Promise<LayoutSaveResult | undefined> {
    let saveResult: LayoutSaveResult | undefined;
    await act(async () => {
      saveResult = await result.current.save();
    });
    return saveResult;
  }

  it.each([
    [
      'a 412',
      () => new PreconditionFailedError(),
      { kind: 'preconditionFailed' }
    ],
    [
      'a concurrent modification 409',
      concurrentModification,
      { kind: 'concurrentModification' }
    ]
  ])(
    'drops only the status change of the crop that changed elsewhere after %s',
    async (_label, rejection, expected) => {
      mockedBatchUpdate.mockRejectedValue(rejection());
      const { result, rerender, invalidateBeds } = renderReloadableDraft();
      expect(result.current.pendingCount).toBe(3);

      expect(await saveDraft(result)).toEqual(expected);
      expect(invalidateBeds).toHaveBeenCalledWith([BED_ID]);

      rerender({
        cropsByBed: buildServer([
          { ...tomato, growthStatus: 'dead', version: 2 },
          lettuce,
          basil
        ])
      });

      const crops = result.current.effectiveCropsByBed.get(BED_ID) ?? [];
      expect(result.current.pendingCount).toBe(2);
      expect(crops.find((crop) => crop.id === 'c1')?.growthStatus).toBe('dead');
      expect(crops.find((crop) => crop.id === 'c2')?.position).toEqual({
        x: 90,
        y: 30
      });
      expect(crops.find((crop) => crop.id === 'c3')?.growthStatus).toBe(
        'growing'
      );
    }
  );

  it('keeps the status changes after a network error', async () => {
    mockedBatchUpdate.mockRejectedValue(new Error('offline'));
    const { result } = renderReloadableDraft();

    expect(await saveDraft(result)).toEqual({ kind: 'error' });
    expect(result.current.pendingCount).toBe(3);
  });
});

describe('useLayoutPlantingDraft status changes of several crops', () => {
  it('stages the statuses of saved and created crops in one call', () => {
    const tomato = buildCropPlacementItem({ id: 'c1', bedId: BED_ID });
    const lettuce = buildCropPlacementItem({
      id: 'c2',
      bedId: BED_ID,
      growthStatus: 'growing'
    });
    const { result } = renderDraft(buildServer([tomato, lettuce]));
    let createdId = '';
    act(() => {
      createdId = result.current.addCrop({
        bedId: BED_ID,
        plantId: 'plant-1',
        commonName: 'Albahaca',
        vitalRadius: 20,
        position: { x: 150, y: 150 }
      });
    });

    act(() =>
      result.current.setCropStatuses([
        { id: 'c1', status: 'dead' },
        { id: 'c2', status: 'dead' },
        { id: createdId, status: 'dead' }
      ])
    );

    expect(result.current.pendingCount).toBe(3);
    expect(
      result.current.effectiveCropsByBed
        .get(BED_ID)
        ?.map((crop) => crop.growthStatus)
    ).toEqual(['dead', 'dead', 'dead']);
  });
});

describe('useLayoutPlantingDraft removals with a reason', () => {
  const HARVESTED = { reason: 'harvested', endedAt: '2026-12-06' } as const;
  const saved = buildCropPlacementItem({
    id: 'c1',
    bedId: BED_ID,
    version: 4,
    position: { x: 50, y: 50 },
    growthStatus: 'growing'
  });

  function findCrop(
    result: ReturnType<typeof renderDraft>['result'],
    id: string
  ): CropPlacementItem | undefined {
    return result.current.effectiveCropsByBed
      .get(BED_ID)
      ?.find((crop) => crop.id === id);
  }

  function addNewCrop(
    result: ReturnType<typeof renderDraft>['result']
  ): string {
    let id = '';
    act(() => {
      id = result.current.addCrop({
        bedId: BED_ID,
        plantId: 'np',
        commonName: 'Nueva',
        vitalRadius: 20,
        position: { x: 120, y: 120 }
      });
    });
    return id;
  }

  it('counts one change per retired saved crop and frees its space', () => {
    const { result } = renderDraft(buildServer([saved]));

    act(() => result.current.removeCrops(['c1'], HARVESTED));

    expect(result.current.pendingCount).toBe(1);
    expect(result.current.effectiveCropsByBed.get(BED_ID)).toHaveLength(0);
  });

  it('drops the pending move and status change of a retired crop', () => {
    const { result } = renderDraft(buildServer([saved]));
    act(() => result.current.moveCrop('c1', { x: 70, y: 70 }));
    act(() => result.current.setCropStatuses([{ id: 'c1', status: 'dead' }]));
    expect(result.current.pendingCount).toBe(2);

    act(() => result.current.removeCrops(['c1'], HARVESTED));

    expect(result.current.pendingCount).toBe(1);
  });

  it('takes new crops out of the draft without recording a removal', () => {
    const { result } = renderDraft(buildServer([saved]));
    const newId = addNewCrop(result);

    act(() => result.current.removeCrops(['c1', newId], HARVESTED));

    expect(result.current.pendingCount).toBe(1);
    expect(result.current.effectiveCropsByBed.get(BED_ID)).toHaveLength(0);
  });

  it('clears the removals when discarding', () => {
    const { result } = renderDraft(buildServer([saved]));
    act(() => result.current.removeCrops(['c1'], HARVESTED));

    act(() => result.current.discardChanges());

    expect(result.current.pendingCount).toBe(0);
    expect(findCrop(result, 'c1')?.growthStatus).toBe('growing');
  });

  it('clears the removals after a successful save', async () => {
    mockedBatchRemove.mockResolvedValue(undefined);
    const { result } = renderDraft(buildServer([saved]));
    act(() => result.current.removeCrops(['c1'], HARVESTED));

    await act(async () => {
      await result.current.save();
    });

    expect(result.current.pendingCount).toBe(0);
    expect(result.current.hasChanges).toBe(false);
  });

  it('takes a restored crop out of the removals', () => {
    const { result } = renderDraft(buildServer([saved]));
    act(() => result.current.removeCrops(['c1'], HARVESTED));

    act(() => result.current.restoreCrops([saved]));

    expect(result.current.pendingCount).toBe(0);
    expect(findCrop(result, 'c1')).toBeDefined();
  });

  it('sends the reason and end day of a retirement and none for a mistake', async () => {
    const other = buildCropPlacementItem({
      id: 'c2',
      bedId: BED_ID,
      version: 2
    });
    mockedBatchRemove.mockResolvedValue(undefined);
    const { result } = renderDraft(buildServer([saved, other]));
    act(() => result.current.removeCrops(['c1'], HARVESTED));
    act(() => result.current.removeCrops(['c2']));

    await act(async () => {
      await result.current.save();
    });

    expect(mockedBatchRemove).toHaveBeenCalledTimes(1);
    expect(mockedBatchRemove).toHaveBeenCalledWith({
      items: [
        { id: 'c1', version: 4, reason: 'harvested', endedAt: '2026-12-06' },
        { id: 'c2', version: 2, reason: 'mistake' }
      ]
    });
    expect(mockedBatchUpdate).not.toHaveBeenCalled();
  });
});

describe('useLayoutPlantingDraft initial growth status', () => {
  const lettuce = {
    bedId: BED_ID,
    plantId: 'plant-1',
    commonName: 'Lechuga',
    vitalRadius: 20,
    position: { x: 10, y: 10 }
  };

  function renderTypedDraft(bedType?: 'seedbed' | 'in_ground') {
    return renderHook(() =>
      useLayoutPlantingDraft({
        cropsByBed: buildServer([]),
        invalidateBeds: vi.fn().mockResolvedValue(undefined),
        bedsById: new Map([[BED_ID, { bedType }]])
      })
    );
  }

  async function saveAndReadStatuses(
    result: ReturnType<typeof renderTypedDraft>['result']
  ): Promise<readonly (CropGrowthStatus | undefined)[]> {
    mockedBatchPlace.mockResolvedValue({ data: [] });
    await act(async () => {
      await result.current.save();
    });
    return mockedBatchPlace.mock.calls[0][0].items.map(
      (item) => item.growthStatus
    );
  }

  it('sows crops of a seedbed as seeded', async () => {
    const { result } = renderTypedDraft('seedbed');

    act(() => {
      result.current.addCrops([
        lettuce,
        { ...lettuce, position: { x: 11, y: 10 } }
      ]);
    });

    expect(
      result.current.effectiveCropsByBed
        .get(BED_ID)
        ?.map((crop) => crop.growthStatus)
    ).toEqual(['seeded', 'seeded']);
    expect(await saveAndReadStatuses(result)).toEqual(['seeded', 'seeded']);
  });

  it('sends the status the user chose for a new crop of a seedbed', async () => {
    const { result } = renderTypedDraft('seedbed');
    let id = '';

    act(() => {
      id = result.current.addCrop(lettuce);
    });
    act(() => result.current.setCropStatuses([{ id, status: 'growing' }]));

    expect(await saveAndReadStatuses(result)).toEqual(['growing']);
  });

  it.each([['in_ground' as const], [undefined]])(
    'plants crops of a %s bed as planted',
    async (bedType) => {
      const { result } = renderTypedDraft(bedType);

      act(() => {
        result.current.addCrop(lettuce);
      });

      expect(await saveAndReadStatuses(result)).toEqual(['planted']);
    }
  );
});

describe('useLayoutPlantingDraft replacePendingSeedLot', () => {
  it('replaces the seedLotId of pending created crops with the new lot id', () => {
    const { result } = renderDraft(buildServer([]));
    act(() => {
      result.current.addCrops([
        {
          bedId: BED_ID,
          plantId: 'p1',
          commonName: 'Tomate',
          vitalRadius: 5,
          position: { x: 10, y: 10 },
          seedLotId: 'old-lot'
        },
        {
          bedId: BED_ID,
          plantId: 'p2',
          commonName: 'Pimiento',
          vitalRadius: 5,
          position: { x: 20, y: 20 },
          seedLotId: 'other-lot'
        }
      ]);
    });

    act(() => {
      result.current.replacePendingSeedLot('old-lot', 'new-lot');
    });

    const crops = result.current.effectiveCropsByBed.get(BED_ID) ?? [];
    expect(crops.find((c) => c.commonName === 'Tomate')?.seedLotId).toBe(
      'new-lot'
    );
    expect(crops.find((c) => c.commonName === 'Pimiento')?.seedLotId).toBe(
      'other-lot'
    );
  });

  it('removes the seedLotId from pending created crops when newId is null', () => {
    const { result } = renderDraft(buildServer([]));
    act(() => {
      result.current.addCrop({
        bedId: BED_ID,
        plantId: 'p1',
        commonName: 'Tomate',
        vitalRadius: 5,
        position: { x: 10, y: 10 },
        seedLotId: 'old-lot'
      });
    });

    act(() => {
      result.current.replacePendingSeedLot('old-lot', null);
    });

    const crops = result.current.effectiveCropsByBed.get(BED_ID) ?? [];
    expect(crops[0].seedLotId).toBeUndefined();
  });
});

describe('useLayoutPlantingDraft with unplaced crops', () => {
  const unplaced = omitKeys(
    buildCropPlacementItem({ id: 'u1', bedId: BED_ID, version: 2 }),
    ['position']
  );

  function renderWithUnplaced() {
    return renderHook(() =>
      useLayoutPlantingDraft({
        cropsByBed: buildServer([]),
        unplacedByBed: new Map([[BED_ID, [unplaced]]]),
        invalidateBeds: vi.fn().mockResolvedValue(undefined)
      })
    );
  }

  it('always keeps the move of an unplaced crop', () => {
    const { result } = renderWithUnplaced();

    act(() =>
      result.current.moveCrops([{ id: 'u1', position: { x: 0, y: 0 } }])
    );

    expect(result.current.pendingCount).toBe(1);
  });

  it('adds the placed crop to its bed as moved', () => {
    const { result } = renderWithUnplaced();

    act(() => result.current.moveCrop('u1', { x: 30, y: 40 }));

    expect(result.current.effectiveCropsByBed.get(BED_ID)).toEqual([
      expect.objectContaining({
        id: 'u1',
        position: { x: 30, y: 40 },
        hasMoved: true
      })
    ]);
  });

  it('drops the placed and removed crops from the unplaced list', () => {
    const { result } = renderWithUnplaced();
    expect(result.current.effectiveUnplacedByBed.get(BED_ID)).toHaveLength(1);

    act(() => result.current.moveCrop('u1', { x: 30, y: 40 }));
    expect(result.current.effectiveUnplacedByBed.get(BED_ID)).toEqual([]);

    act(() => result.current.clearMoves(['u1']));
    act(() => result.current.removeCrops(['u1']));
    expect(result.current.effectiveUnplacedByBed.get(BED_ID)).toEqual([]);
  });

  it('applies the status changes to the unplaced list', () => {
    const { result } = renderWithUnplaced();

    act(() => result.current.setCropStatuses([{ id: 'u1', status: 'dead' }]));

    expect(result.current.effectiveUnplacedByBed.get(BED_ID)).toEqual([
      expect.objectContaining({
        id: 'u1',
        growthStatus: 'dead',
        hasStatusChange: true
      })
    ]);
  });

  it.each([
    ['placing', (draft: DraftResult) => draft.moveCrop('u1', { x: 3, y: 4 })],
    ['removing', (draft: DraftResult) => draft.removeCrops(['u1'])],
    [
      'changing the status of',
      (draft: DraftResult) =>
        draft.setCropStatuses([{ id: 'u1', status: 'dead' }])
    ]
  ])('counts %s an unplaced crop as a pending change', (_label, change) => {
    const { result } = renderWithUnplaced();

    act(() => change(result.current));

    expect(result.current.pendingCount).toBe(1);
  });

  it('takes a placed and then removed unplaced crop off the plan', () => {
    const { result } = renderWithUnplaced();
    act(() => result.current.moveCrop('u1', { x: 30, y: 40 }));

    act(() => result.current.removeCrops(['u1']));

    expect(result.current.effectiveCropsByBed.get(BED_ID)).toEqual([]);
    expect(result.current.effectiveUnplacedByBed.get(BED_ID)).toEqual([]);
  });

  it('clears the moves of the given ids', () => {
    const { result } = renderWithUnplaced();
    act(() => result.current.moveCrop('u1', { x: 30, y: 40 }));

    act(() => result.current.clearMoves(['u1']));

    expect(result.current.pendingCount).toBe(0);
    expect(result.current.effectiveUnplacedByBed.get(BED_ID)).toHaveLength(1);
  });

  it('restores a removed unplaced crop without giving it a position', () => {
    const { result } = renderWithUnplaced();
    act(() => result.current.removeCrops(['u1']));

    act(() => result.current.restoreCrops([unplaced]));

    expect(result.current.pendingCount).toBe(0);
    expect(result.current.effectiveUnplacedByBed.get(BED_ID)).toEqual([
      expect.objectContaining({ id: 'u1' })
    ]);
    expect(result.current.effectiveCropsByBed.get(BED_ID)).toEqual([]);
  });
});
