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
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);
const mockedBatchRemove = vi.mocked(batchRemovePlantInstances);
const mockedBatchUpdate = vi.mocked(batchUpdatePlantInstances);

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';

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
      items: [{ id: 'c2', version: 5 }]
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
        items: [{ id: 'a2', version: 2 }]
      });
      expect(mockedBatchRemove).toHaveBeenCalledWith({
        items: [{ id: 'b2', version: 4 }]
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
