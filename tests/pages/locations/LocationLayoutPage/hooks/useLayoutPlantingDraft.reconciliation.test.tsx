import { onlineManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { SAVE_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { CORRECTION_SIDES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances,
  getAllPlantInstancesByBeds
} from '../../../../../src/services/plantInstances.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../../src/shared/auth/session';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import { VALID_TEST_TOKEN } from '../../../../fixtures/auth/authFixtures';
import { buildCorrectionTransition } from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildPlantInstance } from '../../../../fixtures/plantInstances/buildPlantInstance';
import {
  OFF_PLAN_BEDS,
  openCachedPlan,
  PLAN_BEDS,
  PLANT_ID,
  planWithCrops,
  planWithoutFirstBed,
  savedCrop,
  SERVER_CROP_ID,
  type CachedPlan
} from '../../../../test-utils/cachedPlanDraft';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn(),
  getAllPlantInstancesByBeds: vi.fn()
}));

const NO_NETWORK = new TypeError('Failed to fetch');
const PLACE = { x: 10, y: 10 };
const LATER_PLACE = { x: 90, y: 90 };

const LOT_NOT_SAVED =
  'La planta ya estaba guardada, aunque no nos llegó la confirmación, y este cambio posterior no se guardó. Vuelve a hacerlo: Tomate: Lote de semillas';

const toastMessages = () =>
  toastStore.getSnapshot().map(({ message }) => message);
const pendingCount = ({ result }: CachedPlan) =>
  result.current.draft.pendingCount;
const createdIds = ({ result }: CachedPlan) =>
  result.current.draft.created.map(({ id }) => id);
const undo = ({ result }: CachedPlan) =>
  act(() => result.current.history.undo());
const redo = ({ result }: CachedPlan) =>
  act(() => result.current.history.redo());

async function sowWithoutAnswer(plan: CachedPlan): Promise<string> {
  const [id = ''] = plan.sow(PLAN_BEDS.first);
  vi.mocked(batchPlacePlantInstances).mockRejectedValueOnce(NO_NETWORK);
  plan.readPlan.mockRejectedValueOnce(NO_NETWORK);
  await plan.save();
  plan.readPlan.mockResolvedValue(
    planWithCrops({ first: [savedCrop({ id, position: PLACE })] })
  );
  return id;
}

function moveTo(
  { result }: CachedPlan,
  phase: (typeof SAVE_PHASES)[keyof typeof SAVE_PHASES]
): void {
  act(() =>
    result.current.interaction.dispatch({
      type: INTERACTION_EVENTS.savePhaseChanged,
      phase
    })
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  toastStore.clearToasts();
  vi.mocked(batchRemovePlantInstances).mockResolvedValue(undefined);
});

describe('pending crops when the plan is read again', () => {
  it('waits for the end of the save to forget a saved sowing', async () => {
    const plan = openCachedPlan();
    const id = await sowWithoutAnswer(plan);
    act(() =>
      plan.result.current.interaction.dispatch({
        type: INTERACTION_EVENTS.savingStarted
      })
    );

    await plan.reload();
    expect(createdIds(plan)).toEqual([id]);

    moveTo(plan, SAVE_PHASES.idle);
    expect(createdIds(plan)).toEqual([]);
    expect(plan.shownIds()).toEqual([id]);
  });

  it('tells what is left when the reload shows a sowing without an answer', async () => {
    const plan = openCachedPlan();
    const [id = ''] = plan.sow(PLAN_BEDS.first);
    plan.sow(PLAN_BEDS.second);
    vi.mocked(batchPlacePlantInstances).mockRejectedValueOnce(NO_NETWORK);
    plan.readPlan.mockResolvedValue(
      planWithCrops({ first: [savedCrop({ id, position: PLACE })] })
    );

    expect(await plan.save()).toEqual({ kind: 'error', remainingCount: 1 });
    expect(pendingCount(plan)).toBe(1);
  });

  it('removes from the server the sowing undone after the reload', async () => {
    const plan = openCachedPlan();
    const id = await sowWithoutAnswer(plan);
    await plan.reload();
    expect(pendingCount(plan)).toBe(0);

    undo(plan);

    expect([...plan.result.current.draft.removals.keys()]).toEqual([id]);
    expect(plan.shownIds()).toEqual([]);
  });

  it('does not send again a sowing undone and redone after the reload', async () => {
    const plan = openCachedPlan();
    const id = await sowWithoutAnswer(plan);
    await plan.reload();

    undo(plan);
    redo(plan);

    expect(pendingCount(plan)).toBe(0);
    expect(plan.shownIds()).toEqual([id]);
  });

  it('keeps the place given after sending the sowing', async () => {
    const plan = openCachedPlan();
    const id = await sowWithoutAnswer(plan);
    act(() =>
      plan.result.current.history.moveCrops([{ id, position: LATER_PLACE }])
    );

    await plan.reload();

    expect(createdIds(plan)).toEqual([]);
    expect(pendingCount(plan)).toBe(1);
    expect(
      plan.result.current.draft.effectiveCropsByBed.get(PLAN_BEDS.first)
    ).toEqual([expect.objectContaining({ id, position: LATER_PLACE })]);
  });

  it('tells the lot chosen after sending the sowing that is lost', async () => {
    const plan = openCachedPlan();
    const [id = ''] = plan.sow(PLAN_BEDS.first, 1, { seedLotId: 'lot-1' });
    vi.mocked(batchPlacePlantInstances).mockRejectedValueOnce(NO_NETWORK);
    plan.readPlan.mockRejectedValueOnce(NO_NETWORK);
    await plan.save();
    act(() =>
      plan.result.current.draft.replacePendingSeedLot('lot-1', 'lot-2')
    );
    plan.readPlan.mockResolvedValue(
      planWithCrops({ first: [savedCrop({ id, position: PLACE })] })
    );

    await plan.reload();

    expect(pendingCount(plan)).toBe(0);
    expect(toastMessages()).toEqual([LOT_NOT_SAVED]);
  });

  it('tells the lot lost when a second save finds the crop of the first one', async () => {
    const plan = openCachedPlan();
    const [id = ''] = plan.sow(PLAN_BEDS.first, 1, { seedLotId: 'lot-1' });
    vi.mocked(batchPlacePlantInstances)
      .mockRejectedValueOnce(NO_NETWORK)
      .mockRejectedValueOnce(new ApiError('Duplicated', 409));
    plan.readPlan.mockRejectedValueOnce(NO_NETWORK);
    await plan.save();
    act(() =>
      plan.result.current.draft.replacePendingSeedLot('lot-1', 'lot-2')
    );
    plan.readPlan.mockResolvedValue(
      planWithCrops({ first: [savedCrop({ id, position: PLACE })] })
    );

    expect((await plan.save()).kind).toBe('ok');

    expect(toastMessages()).toEqual([LOT_NOT_SAVED]);
  });

  it('forgets what was sent when the plan shows that it never arrived', async () => {
    const plan = openCachedPlan();
    const [id = ''] = plan.sow(PLAN_BEDS.first, 1, { seedLotId: 'lot-1' });
    vi.mocked(batchPlacePlantInstances).mockRejectedValue(NO_NETWORK);
    plan.readPlan.mockResolvedValueOnce(planWithCrops());
    await plan.save();
    act(() =>
      plan.result.current.draft.replacePendingSeedLot('lot-1', 'lot-2')
    );
    plan.readPlan.mockResolvedValue(
      planWithCrops({ first: [savedCrop({ id, position: PLACE })] })
    );

    expect((await plan.save()).kind).toBe('ok');

    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('forgets nothing while the crops are not loaded', async () => {
    const plan = openCachedPlan();
    act(() => plan.result.current.history.removeCrops([SERVER_CROP_ID]));
    plan.readPlan.mockResolvedValue(planWithCrops({ first: [] }));
    plan.rerender({ areCropsLoaded: false });

    await plan.reload();
    expect(pendingCount(plan)).toBe(1);

    plan.rerender({ areCropsLoaded: true });
    expect(pendingCount(plan)).toBe(0);
  });

  it('keeps the changes of a bed taken off the plan being edited', () => {
    const plan = openCachedPlan();
    act(() =>
      plan.result.current.history.moveCrops([
        { id: SERVER_CROP_ID, position: LATER_PLACE }
      ])
    );

    plan.rerender({ areBedsShown: false });
    plan.rerender({ areBedsShown: true });

    expect(pendingCount(plan)).toBe(1);
  });

  it('shows again a saved crop deleted before the reload and lets it be deleted', async () => {
    const plan = openCachedPlan();
    const id = await sowWithoutAnswer(plan);
    act(() => plan.result.current.history.removeCrops([id]));
    expect(plan.shownIds()).not.toContain(id);
    expect(pendingCount(plan)).toBe(0);

    await plan.reload();
    moveTo(plan, SAVE_PHASES.idle);
    expect(plan.shownIds()).toEqual([id]);
    expect(pendingCount(plan)).toBe(0);

    act(() => plan.result.current.history.removeCrops([id]));
    plan.readPlan.mockResolvedValue(planWithCrops({ first: [] }));
    expect(await plan.save()).toEqual({ kind: 'ok' });
    expect(batchRemovePlantInstances).toHaveBeenCalledOnce();
    expect(plan.shownIds()).toEqual([]);
  });
});

describe('changes of a crop that someone else changed meanwhile', () => {
  const CHANGED = new ApiError('Changed', 412);
  const moveServerCrop = ({ result }: CachedPlan) =>
    act(() =>
      result.current.history.moveCrops([
        { id: SERVER_CROP_ID, position: LATER_PLACE }
      ])
    );
  const harvestServerCrop = ({ result }: CachedPlan) =>
    act(() =>
      result.current.history.changeCropsStatus([SERVER_CROP_ID], 'harvested')
    );
  const correctServerCrop = ({ result }: CachedPlan) =>
    act(() =>
      result.current.draft.correctCrops(
        [
          buildCorrectionTransition({
            cropId: SERVER_CROP_ID,
            cropName: 'Tomate'
          })
        ],
        CORRECTION_SIDES.to
      )
    );
  const withoutTheCrop = planWithCrops({ first: [] });

  it.each([
    ['moved', moveServerCrop],
    ['marked as harvested', harvestServerCrop],
    ['corrected', correctServerCrop]
  ])(
    'are not taken as saved when the crop was %s and removed elsewhere',
    async (_change, change) => {
      const plan = openCachedPlan();
      change(plan);
      vi.mocked(batchUpdatePlantInstances).mockRejectedValue(CHANGED);
      plan.readPlan.mockResolvedValue(withoutTheCrop);

      expect(await plan.save()).toEqual({ kind: 'changedElsewhere' });

      expect(pendingCount(plan)).toBe(0);
      expect(plan.phase()).toBe(SAVE_PHASES.idle);
      expect(plan.result.current.history.canUndo).toBe(false);
    }
  );

  it('are not taken as saved when someone else gave the crop another status', async () => {
    const plan = openCachedPlan();
    harvestServerCrop(plan);
    vi.mocked(batchUpdatePlantInstances).mockRejectedValue(CHANGED);
    plan.readPlan.mockResolvedValue(
      planWithCrops({
        first: [savedCrop({ id: SERVER_CROP_ID, growthStatus: 'dead' })]
      })
    );

    expect(await plan.save()).toEqual({ kind: 'changedElsewhere' });
  });

  it('are saved when the crop to remove is already gone', async () => {
    const plan = openCachedPlan();
    act(() => plan.result.current.history.removeCrops([SERVER_CROP_ID]));
    vi.mocked(batchRemovePlantInstances).mockRejectedValue(CHANGED);
    plan.readPlan.mockResolvedValue(withoutTheCrop);

    expect(await plan.save()).toEqual({ kind: 'ok' });
  });
});

describe('pending changes of a bed that someone else took off the plan', () => {
  const movedCrop = (plan: CachedPlan) =>
    act(() =>
      plan.result.current.history.moveCrops([
        { id: SERVER_CROP_ID, position: LATER_PLACE }
      ])
    );
  const harvestedCrop = (plan: CachedPlan) =>
    act(() =>
      plan.result.current.history.changeCropsStatus(
        [SERVER_CROP_ID],
        'harvested'
      )
    );
  const removedCrop = (plan: CachedPlan) =>
    act(() => plan.result.current.history.removeCrops([SERVER_CROP_ID]));

  it.each([
    ['moved', movedCrop],
    ['marked as harvested', harvestedCrop],
    ['removed', removedCrop]
  ])(
    'are not taken as saved with another sowing when a crop was %s',
    async (_change, change) => {
      const plan = openCachedPlan();
      change(plan);
      plan.sow(PLAN_BEDS.second);
      vi.mocked(batchPlacePlantInstances).mockResolvedValue({ data: [] });
      plan.readPlan.mockResolvedValue(planWithoutFirstBed());
      await plan.reload();

      expect(await plan.save()).toEqual({ kind: 'changedElsewhere' });

      expect(pendingCount(plan)).toBe(0);
      expect(plan.phase()).toBe(SAVE_PHASES.idle);
    }
  );
});

describe('pending crops of a bed placed only on the plan being edited', () => {
  const OFF_PLAN_CROP_ID = 'crop-of-unplaced-bed';

  const placeBeds = (plan: CachedPlan, bedsPlacedInDraft: readonly string[]) =>
    plan.rerender({ bedsPlacedInDraft });

  async function openWithMovedCrop(): Promise<CachedPlan> {
    vi.mocked(getAllPlantInstancesByBeds).mockResolvedValueOnce({
      data: [
        buildPlantInstance({
          id: OFF_PLAN_CROP_ID,
          bedId: OFF_PLAN_BEDS.first,
          plantId: PLANT_ID,
          position: PLACE
        })
      ]
    });
    const plan = openCachedPlan({ bedsPlacedInDraft: [OFF_PLAN_BEDS.first] });
    await waitFor(() => expect(plan.shownIds()).toContain(OFF_PLAN_CROP_ID));
    act(() =>
      plan.result.current.history.moveCrops([
        { id: OFF_PLAN_CROP_ID, position: LATER_PLACE }
      ])
    );
    expect(pendingCount(plan)).toBe(1);
    return plan;
  }

  beforeEach(() => {
    setStoredToken(VALID_TEST_TOKEN);
    vi.mocked(getAllPlantInstancesByBeds).mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    clearStoredToken();
  });

  it('stay when the crops of the next placed bed cannot be read', async () => {
    const plan = await openWithMovedCrop();
    vi.mocked(getAllPlantInstancesByBeds).mockRejectedValue(NO_NETWORK);

    placeBeds(plan, [OFF_PLAN_BEDS.first, OFF_PLAN_BEDS.second]);
    await waitFor(() =>
      expect(getAllPlantInstancesByBeds).toHaveBeenCalledTimes(2)
    );
    await waitFor(() => expect(plan.result.current.isLoading).toBe(false));

    expect(plan.shownIds()).not.toContain(OFF_PLAN_CROP_ID);
    expect(pendingCount(plan)).toBe(1);
  });

  it('stay when the next bed is placed without network', async () => {
    const plan = await openWithMovedCrop();
    act(() => onlineManager.setOnline(false));

    placeBeds(plan, [OFF_PLAN_BEDS.first, OFF_PLAN_BEDS.second]);

    expect(plan.result.current.isLoading).toBe(false);
    expect(pendingCount(plan)).toBe(1);
  });

  it('come back when the placement of the bed is undone and redone', async () => {
    const plan = await openWithMovedCrop();

    placeBeds(plan, []);
    placeBeds(plan, [OFF_PLAN_BEDS.first]);

    expect(pendingCount(plan)).toBe(1);
  });

  it('stay when the save of another bed fails', async () => {
    const plan = await openWithMovedCrop();
    plan.sow(PLAN_BEDS.first);
    vi.mocked(batchUpdatePlantInstances).mockRejectedValue(NO_NETWORK);
    plan.readPlan.mockResolvedValue(planWithCrops());

    expect((await plan.save()).kind).toBe('error');

    expect(pendingCount(plan)).toBe(2);
  });

  it('go away when someone else deletes the bed', async () => {
    const plan = await openWithMovedCrop();
    const { layout, etag } = planWithCrops();
    plan.readPlan.mockResolvedValue({
      layout: { ...layout, unplacedBeds: [] },
      etag
    });

    await plan.reload();
    placeBeds(plan, []);

    expect(pendingCount(plan)).toBe(0);
  });
});
