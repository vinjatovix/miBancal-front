import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { SAVE_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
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
import { buildMarqueeGesture } from '../../../../fixtures/interactionGestureFixtures';
import { buildSelectState } from '../../../../fixtures/layoutInteractionFixtures';
import {
  buildCropPlacementItem,
  buildLayoutCreateInput
} from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildSpatialConflictError } from '../../../../fixtures/plantInstances/buildSpatialConflictError';
import {
  createDeferred,
  type Deferred
} from '../../../../test-utils/createDeferred';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);
const mockedBatchRemove = vi.mocked(batchRemovePlantInstances);
const mockedBatchUpdate = vi.mocked(batchUpdatePlantInstances);

const BED_A = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';
const BED_B = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const serverA = buildCropPlacementItem({
  id: 'srv-a',
  bedId: BED_A,
  version: 2,
  position: { x: 100, y: 100 }
});
const serverB = buildCropPlacementItem({
  id: 'srv-b',
  bedId: BED_B,
  version: 5,
  position: { x: 100, y: 100 }
});

function renderDraft(
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]> = new Map([
    [BED_A, [serverA]],
    [BED_B, [serverB]]
  ])
) {
  const invalidateBeds = vi.fn().mockResolvedValue(undefined);
  const view = renderHook(() =>
    useLayoutPlantingDraft({ cropsByBed, invalidateBeds, today: '2026-12-25' })
  );
  return { ...view, invalidateBeds };
}

function addNewCrops(
  result: ReturnType<typeof renderDraft>['result'],
  count: number
): readonly string[] {
  let ids: readonly string[] = [];
  act(() => {
    ids = result.current.addCrops(
      Array.from({ length: count }, (_, index) =>
        buildLayoutCreateInput({
          bedId: BED_A,
          plantId: 'plant-1',
          position: { x: index % 100, y: Math.floor(index / 100) }
        })
      )
    );
  });
  return ids;
}

function placedCounts(): readonly number[] {
  return mockedBatchPlace.mock.calls.map(([payload]) => payload.items.length);
}

function conflict(errors: Record<string, string>): ApiError {
  const payload = buildSpatialConflictError(errors);
  return new ApiError(payload.message, 409, payload.errors);
}

function expectSingleInvalidation(
  invalidateBeds: ReturnType<typeof vi.fn>,
  bedIds: readonly string[]
): void {
  expect(invalidateBeds).toHaveBeenCalledTimes(1);
  const invalidated = invalidateBeds.mock.calls[0][0];
  expect(invalidated).toHaveLength(bedIds.length);
  expect(new Set(invalidated)).toEqual(new Set(bedIds));
}

async function save(
  result: ReturnType<typeof renderDraft>['result']
): Promise<LayoutSaveResult | undefined> {
  let status: LayoutSaveResult | undefined;
  await act(async () => {
    status = await result.current.save();
  });
  return status;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedBatchPlace.mockResolvedValue({ data: [] });
  mockedBatchUpdate.mockResolvedValue({ data: [] });
  mockedBatchRemove.mockResolvedValue(undefined);
});

describe('useLayoutPlantingDraft save results', () => {
  it('returns noop without changes', async () => {
    const { result } = renderDraft();

    expect(await save(result)).toEqual({ kind: 'noop' });
  });

  it('sends the changes once when it is asked twice at the same time', async () => {
    const { result } = renderDraft();
    addNewCrops(result, 1);

    let results: readonly LayoutSaveResult[] = [];
    await act(async () => {
      const { save: saveNow } = result.current;
      results = await Promise.all([saveNow(), saveNow()]);
    });

    expect(results.map(({ kind }) => kind)).toEqual(['ok', 'noop']);
    expect(placedCounts()).toEqual([1]);
  });

  it('marks the new crop rejected by an existing conflict', async () => {
    mockedBatchPlace.mockRejectedValueOnce(
      conflict({
        conflictType: 'existing',
        itemIndex: '1',
        collidingWithCropId: 'srv-a'
      })
    );
    const { result, invalidateBeds } = renderDraft();
    act(() => result.current.moveCrop('srv-b', { x: 50, y: 50 }));
    let ids: readonly string[] = [];
    act(() => {
      ids = result.current.addCrops(
        [10, 60].map((x) =>
          buildLayoutCreateInput({
            bedId: BED_A,
            plantId: 'plant-1',
            position: { x, y: 10 }
          })
        )
      );
    });

    const status = await save(result);

    expect(status).toMatchObject({
      kind: 'spatialConflict',
      conflict: { cause: 'existing' },
      mark: {
        cropId: ids[1],
        position: { x: 60, y: 10 },
        growthStatus: 'planted',
        collidingCropId: 'srv-a'
      }
    });
    expect(result.current.pendingCount).toBe(2);
    expect(
      result.current.effectiveCropsByBed
        .get(BED_A)
        ?.filter((crop) => crop.isNew)
        .map((crop) => crop.id)
    ).toEqual(ids);
    expectSingleInvalidation(invalidateBeds, [BED_A, BED_B]);
  });

  describe('large plans', () => {
    it('places 1000 new crops of a bed in one request', async () => {
      const { result } = renderDraft();
      addNewCrops(result, 1000);

      expect(await save(result)).toEqual({ kind: 'ok' });
      expect(placedCounts()).toEqual([1000]);
    });

    it('places 1001 new crops of a bed in two requests', async () => {
      const { result } = renderDraft();
      addNewCrops(result, 1001);

      expect(await save(result)).toEqual({ kind: 'ok' });
      expect(placedCounts()).toEqual([1000, 1]);
      expect(
        mockedBatchPlace.mock.calls.map(([payload]) => payload.bedId)
      ).toEqual([BED_A, BED_A]);
    });

    it('drops the crops of the saved request when the next one fails', async () => {
      mockedBatchPlace
        .mockResolvedValueOnce({ data: [] })
        .mockRejectedValueOnce(new ApiError('Server error', 500));
      const { result } = renderDraft();
      const ids = addNewCrops(result, 1001);

      expect(await save(result)).toEqual({ kind: 'error', remainingCount: 1 });
      expect(result.current.pendingCount).toBe(1);
      expect(
        result.current.effectiveCropsByBed
          .get(BED_A)
          ?.filter((crop) => crop.isNew)
          .map((crop) => crop.id)
      ).toEqual([ids[1000]]);
    });
  });

  describe('recoverable failures', () => {
    it('splits a request that is too large and saves both halves', async () => {
      mockedBatchPlace.mockRejectedValueOnce(
        new ApiError('Request body too large', 413)
      );
      const { result } = renderDraft();
      addNewCrops(result, 4);

      expect(await save(result)).toEqual({ kind: 'ok' });
      expect(placedCounts()).toEqual([4, 2, 2]);
      expect(result.current.pendingCount).toBe(0);
    });

    it('reports a single crop that is too large to send', async () => {
      mockedBatchPlace.mockRejectedValue(
        new ApiError('Request body too large', 413)
      );
      const { result } = renderDraft();
      addNewCrops(result, 1);

      expect(await save(result)).toEqual({ kind: 'payloadTooLarge' });
      expect(result.current.pendingCount).toBe(1);
    });

    it.each([
      ['with', { conflictType: 'concurrentModification', bedId: BED_A }],
      ['without', { conflictType: 'concurrentModification' }]
    ])(
      'reloads every affected bed on a concurrent modification %s bedId',
      async (_label, errors) => {
        mockedBatchUpdate.mockRejectedValueOnce(conflict(errors));
        const { result, invalidateBeds } = renderDraft();
        act(() => result.current.moveCrop('srv-a', { x: 40, y: 40 }));
        act(() => result.current.moveCrop('srv-b', { x: 40, y: 40 }));
        addNewCrops(result, 1);

        expect(await save(result)).toEqual({ kind: 'concurrentModification' });
        expectSingleInvalidation(invalidateBeds, [BED_A, BED_B]);
        expect(mockedBatchUpdate).toHaveBeenCalledTimes(1);
        expect(mockedBatchPlace).not.toHaveBeenCalled();
        expect(result.current.pendingCount).toBe(3);
      }
    );

    it('keeps the confirmed sowings on a concurrent modification without bedId', async () => {
      mockedBatchPlace.mockRejectedValueOnce(
        conflict({ conflictType: 'concurrentModification' })
      );
      const { result } = renderDraft();
      let ids: readonly string[] = [];
      act(() => {
        ids = result.current.addCrops([
          buildLayoutCreateInput({ bedId: BED_A, sownHere: true })
        ]);
      });

      expect(await save(result)).toEqual({ kind: 'concurrentModification' });
      expect(mockedBatchPlace).toHaveBeenCalledWith({
        bedId: BED_A,
        items: [expect.objectContaining({ id: ids[0], sownHere: true })]
      });
      expect(result.current.pendingCount).toBe(1);
      expect(
        result.current.effectiveCropsByBed
          .get(BED_A)
          ?.find((crop) => crop.isNew)
      ).toMatchObject({ id: ids[0], sownHere: true });
    });

    it('reloads and keeps the draft on a precondition failure', async () => {
      mockedBatchRemove.mockRejectedValueOnce(new PreconditionFailedError());
      const { result, invalidateBeds } = renderDraft();
      act(() => result.current.removeCrops(['srv-a']));
      act(() => result.current.moveCrop('srv-b', { x: 40, y: 40 }));

      expect(await save(result)).toEqual({ kind: 'preconditionFailed' });
      expectSingleInvalidation(invalidateBeds, [BED_A, BED_B]);
      expect(mockedBatchUpdate).not.toHaveBeenCalled();
      expect(result.current.pendingCount).toBe(2);
    });

    it('sends the reloaded version on the next save', async () => {
      mockedBatchUpdate.mockRejectedValueOnce(new PreconditionFailedError());
      const invalidateBeds = vi.fn().mockResolvedValue(undefined);
      const { result, rerender } = renderHook(
        ({ cropsByBed }) =>
          useLayoutPlantingDraft({
            cropsByBed,
            invalidateBeds,
            today: '2026-12-25'
          }),
        { initialProps: { cropsByBed: new Map([[BED_A, [serverA]]]) } }
      );
      act(() => result.current.moveCrop('srv-a', { x: 40, y: 40 }));
      await save(result);

      rerender({
        cropsByBed: new Map([[BED_A, [{ ...serverA, version: 7 }]]])
      });
      await save(result);

      expect(mockedBatchUpdate).toHaveBeenLastCalledWith({
        items: [{ id: 'srv-a', version: 7, position: { x: 40, y: 40 } }]
      });
    });
  });

  describe('rejected retirements', () => {
    const HARVESTED = { reason: 'harvested', endedAt: '2026-12-06' } as const;

    function retireInBothBeds(
      result: ReturnType<typeof renderDraft>['result']
    ) {
      act(() => result.current.removeCrops(['srv-b'], HARVESTED));
      act(() => result.current.removeCrops(['srv-a'], HARVESTED));
    }

    it('keeps the retirement of the rejected bed after a precondition failure', async () => {
      mockedBatchRemove
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new PreconditionFailedError());
      const { result, invalidateBeds } = renderDraft();
      retireInBothBeds(result);

      expect(await save(result)).toEqual({
        kind: 'preconditionFailed',
        remainingCount: 1
      });

      expectSingleInvalidation(invalidateBeds, [BED_A, BED_B]);
      expect(result.current.pendingCount).toBe(1);
      expect(result.current.effectiveCropsByBed.get(BED_A)).toEqual([]);
      expect(result.current.effectiveCropsByBed.get(BED_B)).toEqual([serverB]);
    });

    it('reports a concurrent modification of the retired crops', async () => {
      mockedBatchRemove.mockRejectedValueOnce(
        conflict({ conflictType: 'concurrentModification', bedId: BED_A })
      );
      const { result } = renderDraft();
      act(() => result.current.removeCrops(['srv-a'], HARVESTED));

      expect(await save(result)).toMatchObject({
        kind: 'concurrentModification'
      });
      expect(result.current.pendingCount).toBe(1);
    });

    it('reports a rejected not_germinated reason and keeps the removal pending', async () => {
      mockedBatchRemove.mockRejectedValueOnce(
        new ApiError('Validation failed', 400, {
          'items.0.reason': 'The crop has already germinated'
        })
      );
      const { result, invalidateBeds } = renderDraft();
      act(() =>
        result.current.removeCrops(['srv-a'], { reason: 'not_germinated' })
      );

      expect(await save(result)).toEqual({ kind: 'removalReasonRejected' });

      expectSingleInvalidation(invalidateBeds, [BED_A]);
      expect(result.current.pendingCount).toBe(1);
      expect(result.current.effectiveCropsByBed.get(BED_A)).toEqual([]);
    });

    it('sends holeId and seedLotId for crops sown in a hole and omits them for solitary crops', async () => {
      const HOLE_ID = '00000000-0000-4000-8000-000000000001';
      const SEED_LOT_ID = '00000000-0000-4000-8000-000000000002';
      const { result } = renderDraft();

      act(() => {
        result.current.addCrops([
          buildLayoutCreateInput({
            bedId: BED_A,
            plantId: 'plant-1',
            position: { x: 10, y: 10 },
            holeId: HOLE_ID,
            seedLotId: SEED_LOT_ID
          }),
          buildLayoutCreateInput({
            bedId: BED_A,
            plantId: 'plant-1',
            position: { x: 10, y: 11 },
            holeId: HOLE_ID,
            seedLotId: SEED_LOT_ID
          }),
          buildLayoutCreateInput({
            bedId: BED_A,
            plantId: 'plant-1',
            position: { x: 11, y: 10 },
            holeId: HOLE_ID,
            seedLotId: SEED_LOT_ID
          }),
          buildLayoutCreateInput({
            bedId: BED_A,
            plantId: 'plant-2',
            position: { x: 50, y: 50 }
          })
        ]);
      });

      await save(result);

      expect(mockedBatchPlace).toHaveBeenCalledWith({
        bedId: BED_A,
        items: [
          expect.objectContaining({
            plantId: 'plant-1',
            holeId: HOLE_ID,
            seedLotId: SEED_LOT_ID
          }),
          expect.objectContaining({
            plantId: 'plant-1',
            holeId: HOLE_ID,
            seedLotId: SEED_LOT_ID
          }),
          expect.objectContaining({
            plantId: 'plant-1',
            holeId: HOLE_ID,
            seedLotId: SEED_LOT_ID
          }),
          expect.not.objectContaining({
            holeId: expect.anything(),
            seedLotId: expect.anything()
          })
        ]
      });
    });

    it('reports an invalid end day as a save error and keeps the retirement', async () => {
      mockedBatchRemove.mockRejectedValueOnce(
        new ApiError('Validation failed', 400, {
          'items.0.endedAt': 'Must not be before the crop entered'
        })
      );
      const { result } = renderDraft();
      act(() => result.current.removeCrops(['srv-a'], HARVESTED));

      expect(await save(result)).toEqual({ kind: 'error' });
      expect(result.current.pendingCount).toBe(1);
      expect(result.current.effectiveCropsByBed.get(BED_A)).toEqual([]);
    });
  });
});

function renderLockableDraft() {
  const invalidateBeds = vi.fn().mockResolvedValue(undefined);
  const clearHistory = vi.fn();
  const cropsByBed = new Map([
    [BED_A, [serverA]],
    [BED_B, [serverB]]
  ]);
  const view = renderHook(() => {
    const interaction = useLayoutInteraction(buildSelectState());
    const draft = useLayoutPlantingDraft({
      cropsByBed,
      invalidateBeds,
      today: '2026-12-25',
      interaction
    });
    return { interaction, draft };
  });
  act(() => view.result.current.draft.moveCrop('srv-a', { x: 40, y: 40 }));
  const phase = () => view.result.current.interaction.getState().saving;
  return { ...view, invalidateBeds, clearHistory, phase };
}

const RESPONSES = [
  {
    name: 'succeeds',
    answer: (response: Deferred<{ data: [] }>) =>
      response.resolve({ data: [] }),
    whileReloading: SAVE_PHASES.savedReloading,
    pending: 0
  },
  {
    name: 'fails',
    answer: (response: Deferred<{ data: [] }>) =>
      response.reject(new ApiError('Server error', 500)),
    whileReloading: SAVE_PHASES.saving,
    pending: 1
  }
];

describe('useLayoutPlantingDraft - lock of the plan', () => {
  it.each(RESPONSES)(
    'locks the plan until the reload ends when the save $name',
    async ({ answer, whileReloading, pending }) => {
      const response = createDeferred<{ data: [] }>();
      const reload = createDeferred<undefined>();
      mockedBatchUpdate.mockReturnValueOnce(response.promise);
      const { result, invalidateBeds, clearHistory, phase } =
        renderLockableDraft();
      invalidateBeds.mockReturnValue(reload.promise);

      let saving: Promise<LayoutSaveResult> | undefined;
      act(() => {
        saving = result.current.draft.save(clearHistory);
      });
      expect(phase()).toBe(SAVE_PHASES.saving);

      await act(async () => answer(response));
      expect(invalidateBeds).toHaveBeenCalledOnce();
      expect(phase()).toBe(whileReloading);
      expect(result.current.draft.pendingCount).toBe(1);

      await act(async () => {
        reload.resolve(undefined);
        await saving;
      });
      expect(phase()).toBe(SAVE_PHASES.idle);
      expect(result.current.draft.pendingCount).toBe(pending);
      expect(clearHistory).toHaveBeenCalledTimes(1 - pending);
    }
  );

  it('sends the changes once when it is saved twice in the same turn', async () => {
    const { result, clearHistory } = renderLockableDraft();

    let results: readonly LayoutSaveResult[] = [];
    await act(async () => {
      const { save: saveNow } = result.current.draft;
      results = await Promise.all([
        saveNow(clearHistory),
        saveNow(clearHistory)
      ]);
    });

    expect(results.map(({ kind }) => kind)).toEqual(['ok', 'noop']);
    expect(mockedBatchUpdate).toHaveBeenCalledOnce();
  });

  it('sends nothing during a gesture', async () => {
    const { result, clearHistory, phase } = renderLockableDraft();
    act(() =>
      result.current.interaction.dispatch({
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture: buildMarqueeGesture()
      })
    );

    let outcome: LayoutSaveResult | undefined;
    await act(async () => {
      outcome = await result.current.draft.save(clearHistory);
    });

    expect(outcome).toEqual({ kind: 'noop' });
    expect(mockedBatchUpdate).not.toHaveBeenCalled();
    expect(phase()).toBe(SAVE_PHASES.idle);
  });

  it('leaves nothing pending when the reload breaks after everything was saved', async () => {
    const { result, invalidateBeds, clearHistory, phase } =
      renderLockableDraft();
    invalidateBeds.mockRejectedValue(new Error('No reload'));

    let outcome: LayoutSaveResult | undefined;
    await act(async () => {
      outcome = await result.current.draft.save(clearHistory);
    });

    expect(outcome).toEqual({ kind: 'ok', isPlanOutdated: true });
    expect(phase()).toBe(SAVE_PHASES.savedAwaitingReload);
    expect(result.current.draft.pendingCount).toBe(0);
    expect(clearHistory).toHaveBeenCalledOnce();
  });

  it('frees the plan with the changes when the save and the reload break', async () => {
    mockedBatchUpdate.mockRejectedValueOnce(new ApiError('Server error', 500));
    const { result, invalidateBeds, clearHistory, phase } =
      renderLockableDraft();
    invalidateBeds.mockRejectedValue(new Error('No reload'));

    await act(async () => {
      await result.current.draft.save(clearHistory);
    });

    expect(phase()).toBe(SAVE_PHASES.failedAwaitingReload);
    expect(result.current.draft.pendingCount).toBe(1);
    expect(clearHistory).not.toHaveBeenCalled();
  });
});
