import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SAVE_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances
} from '../../../../../src/services/plantInstances.service';
import type { LocationLayoutWithMeta } from '../../../../../src/services/locations.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import type { BatchPlacePlantInstancesRequest } from '../../../../../src/types/PlantInstance/PlantInstance';
import { buildPlantInstance } from '../../../../fixtures/plantInstances/buildPlantInstance';
import {
  openCachedPlan,
  PLAN_BEDS,
  planWithCrops,
  savedCrop,
  SERVER_CROP_ID
} from '../../../../test-utils/cachedPlanDraft';
import { createDeferred } from '../../../../test-utils/createDeferred';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn(),
  getAllPlantInstancesByBeds: vi.fn()
}));

const mockedPlace = vi.mocked(batchPlacePlantInstances);
const NO_NETWORK = new TypeError('Failed to fetch');
const REJECTED = new ApiError('Server error', 500);

async function confirmSowing({
  bedId,
  items
}: BatchPlacePlantInstancesRequest) {
  return {
    data: items.map(({ id, plantId, position }) =>
      buildPlantInstance({ id, bedId, plantId, position, version: 4 })
    )
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedPlace.mockImplementation(confirmSowing);
  vi.mocked(batchRemovePlantInstances).mockResolvedValue(undefined);
});

afterEach(() => vi.useRealTimers());

describe('planting saved with the plan of the cache', () => {
  it('leaves nothing pending after a save and its reload', async () => {
    const plan = openCachedPlan();
    const [id] = plan.sow(PLAN_BEDS.first);
    plan.readPlan.mockResolvedValue(
      planWithCrops({ first: [savedCrop({ id })] })
    );

    expect(await plan.save()).toEqual({ kind: 'ok' });

    expect(plan.result.current.draft.pendingCount).toBe(0);
    expect(plan.shownIds()).toEqual([id]);
    expect(plan.phase()).toBe(SAVE_PHASES.idle);
  });

  it('shows the saved crops when only the reload fails', async () => {
    const plan = openCachedPlan();
    const ids = plan.sow(PLAN_BEDS.first, 2);
    plan.readPlan.mockRejectedValue(NO_NETWORK);

    expect(await plan.save()).toEqual({ kind: 'ok', isPlanOutdated: true });

    expect(plan.result.current.draft.pendingCount).toBe(0);
    expect(plan.shownIds()).toEqual([SERVER_CROP_ID, ...ids]);
    expect(plan.phase()).toBe(SAVE_PHASES.savedAwaitingReload);
  });

  it('keeps only the crops of the rejected bed after the reload', async () => {
    const plan = openCachedPlan();
    const [saved] = plan.sow(PLAN_BEDS.first);
    const [rejected] = plan.sow(PLAN_BEDS.second);
    mockedPlace
      .mockImplementationOnce(confirmSowing)
      .mockRejectedValueOnce(REJECTED);
    plan.readPlan.mockResolvedValue(
      planWithCrops({ first: [savedCrop({ id: saved })] })
    );

    expect((await plan.save()).kind).toBe('error');

    expect(plan.result.current.draft.created.map(({ id }) => id)).toEqual([
      rejected
    ]);
    expect(plan.phase()).toBe(SAVE_PHASES.idle);
  });

  it('shows once the saved part when the second bed and the reload fail', async () => {
    const plan = openCachedPlan();
    const [saved] = plan.sow(PLAN_BEDS.first);
    const [rejected] = plan.sow(PLAN_BEDS.second);
    mockedPlace
      .mockImplementationOnce(confirmSowing)
      .mockRejectedValueOnce(REJECTED);
    plan.readPlan.mockRejectedValue(NO_NETWORK);

    await plan.save();

    expect(plan.shownIds()).toEqual([SERVER_CROP_ID, saved, rejected]);
    expect(plan.result.current.draft.pendingCount).toBe(1);
    expect(plan.phase()).toBe(SAVE_PHASES.failedAwaitingReload);
  });

  it('does not bring back a removed crop when a sowing and the reload fail', async () => {
    const plan = openCachedPlan();
    act(() => plan.result.current.history.removeCrops([SERVER_CROP_ID]));
    const [rejected] = plan.sow(PLAN_BEDS.second);
    mockedPlace.mockRejectedValueOnce(REJECTED);
    plan.readPlan.mockRejectedValue(NO_NETWORK);

    await plan.save();

    expect(plan.shownIds()).toEqual([rejected]);
    expect(plan.result.current.draft.pendingCount).toBe(1);
  });

  it.each([
    { name: 'confirmed', phase: SAVE_PHASES.savedReloading },
    { name: 'rejected', phase: SAVE_PHASES.saving }
  ])(
    'tells a $name save apart while the plan reloads',
    async ({ name, phase }) => {
      const plan = openCachedPlan();
      plan.sow(PLAN_BEDS.first);
      if (name === 'rejected') mockedPlace.mockRejectedValueOnce(REJECTED);
      const reload = createDeferred<LocationLayoutWithMeta>();
      plan.readPlan.mockReturnValue(reload.promise);

      let saving: Promise<unknown> | undefined;
      await act(async () => {
        saving = plan.result.current.draft.save();
        await vi.waitFor(() => expect(plan.readPlan).toHaveBeenCalledOnce());
      });
      expect(plan.phase()).toBe(phase);

      await act(async () => {
        reload.resolve(planWithCrops());
        await saving;
      });
      expect(plan.phase()).toBe(SAVE_PHASES.idle);
    }
  );

  it('never blinks while the saved crops replace the pending ones', async () => {
    const plan = openCachedPlan();
    const [id] = plan.sow(PLAN_BEDS.first);
    plan.readPlan.mockRejectedValue(NO_NETWORK);
    const shown = plan.watchShownIds();

    await plan.save();

    expect(shown.length).toBeGreaterThan(1);
    for (const ids of shown) expect(ids).toEqual([SERVER_CROP_ID, id]);
  });

  it('waits for another reload when something breaks after the save', async () => {
    const plan = openCachedPlan();
    plan.sow(PLAN_BEDS.first);
    plan.readPlan.mockResolvedValue(planWithCrops());

    await act(async () => {
      await expect(
        plan.result.current.draft.save(() => {
          throw new Error('Broken history');
        })
      ).rejects.toThrow();
    });

    expect(plan.phase()).toBe(SAVE_PHASES.savedAwaitingReload);
  });

  it('gives the plan for outdated when it cannot show what was saved', async () => {
    const plan = openCachedPlan();
    plan.sow(PLAN_BEDS.first);
    vi.spyOn(plan.queryClient, 'setQueryData').mockImplementationOnce(() => {
      throw new Error('Broken cache');
    });

    expect(await plan.save()).toEqual({ kind: 'ok', isPlanOutdated: true });

    expect(plan.phase()).toBe(SAVE_PHASES.savedAwaitingReload);
  });

  it('tells that a change it could not send was not saved', async () => {
    const plan = openCachedPlan({ areCropsLoaded: false });
    act(() =>
      plan.result.current.draft.moveCrop('missing-crop', { x: 1, y: 1 })
    );
    expect(plan.result.current.draft.pendingCount).toBe(1);

    expect(await plan.save()).toEqual({ kind: 'changedElsewhere' });
    expect(plan.phase()).toBe(SAVE_PHASES.idle);

    expect(plan.readPlan).not.toHaveBeenCalled();
    expect(plan.result.current.draft.pendingCount).toBe(0);
  });

  it('does not wait for the plan of a page that is no longer open', async () => {
    const plan = openCachedPlan();
    plan.sow(PLAN_BEDS.first);
    const answer = createDeferred<undefined>();
    mockedPlace.mockImplementationOnce(async (request) => {
      await answer.promise;
      return confirmSowing(request);
    });
    let saving: Promise<unknown> | undefined;
    act(() => {
      saving = plan.result.current.draft.save();
    });
    plan.unmount();

    answer.resolve(undefined);

    expect(await saving).toEqual({ kind: 'ok' });
    expect(plan.readPlan).not.toHaveBeenCalled();
  });
});

describe('planting saved without an answer', () => {
  it('keeps pending only the bed that was not sent', async () => {
    const plan = openCachedPlan();
    const [unanswered] = plan.sow(PLAN_BEDS.first);
    const [unsent] = plan.sow(PLAN_BEDS.second);
    mockedPlace.mockRejectedValueOnce(NO_NETWORK);
    plan.readPlan.mockResolvedValue(
      planWithCrops({ first: [savedCrop({ id: unanswered })] })
    );

    expect((await plan.save()).kind).toBe('error');

    expect(plan.result.current.draft.created.map(({ id }) => id)).toEqual([
      unsent
    ]);
    expect(plan.shownIds()).toEqual([unanswered, unsent]);
    expect(plan.result.current.history.canUndo).toBe(true);
  });

  it.each([
    { reloaded: 'both beds', isSecondSaved: true },
    { reloaded: 'only the first bed', isSecondSaved: false }
  ])(
    'decides with the reload when it shows $reloaded',
    async ({ isSecondSaved }) => {
      const plan = openCachedPlan();
      const [first] = plan.sow(PLAN_BEDS.first);
      const [second] = plan.sow(PLAN_BEDS.second);
      mockedPlace
        .mockImplementationOnce(confirmSowing)
        .mockRejectedValueOnce(NO_NETWORK);
      plan.readPlan.mockResolvedValue(
        planWithCrops({
          first: [savedCrop({ id: first })],
          second: isSecondSaved ? [savedCrop({ id: second })] : []
        })
      );

      const { kind } = await plan.save();

      expect(kind).toBe(isSecondSaved ? 'ok' : 'error');
      expect(plan.result.current.history.canUndo).toBe(!isSecondSaved);
      expect(plan.result.current.draft.created.map(({ id }) => id)).toEqual(
        isSecondSaved ? [] : [second]
      );
    }
  );

  it('gives a second save for done when the plan already had the crop', async () => {
    const plan = openCachedPlan();
    const [id] = plan.sow(PLAN_BEDS.first);
    mockedPlace
      .mockRejectedValueOnce(NO_NETWORK)
      .mockRejectedValueOnce(new ApiError('Duplicated', 409));
    plan.readPlan.mockRejectedValueOnce(NO_NETWORK);
    await plan.save();
    expect(plan.phase()).toBe(SAVE_PHASES.failedAwaitingReload);
    plan.readPlan.mockResolvedValue(
      planWithCrops({ first: [savedCrop({ id })] })
    );

    expect(await plan.save()).toEqual({ kind: 'ok' });

    expect(plan.result.current.draft.pendingCount).toBe(0);
    expect(plan.result.current.history.canUndo).toBe(false);
  });
});
