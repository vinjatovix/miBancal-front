import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCropDetailsForm } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsForm';
import { useCropDetailsFormState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsFormState';
import { cropToCorrect } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/correctionTargets';
import { detailedCropsOf } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import { useLayoutPlantingDraft } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import { useLayoutPlantingHistory } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingHistory';
import {
  batchPlacePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  buildCropToCorrect,
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import {
  buildCropPlacementItem,
  buildLayoutCreateInput,
  buildPlantInstance
} from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const SAVED_BED = 'bed-1';
const FAILED_BED = 'bed-2';
const SEEDBED = 'bed-3';
const BEDS = new Map([[SEEDBED, { bedType: 'seedbed' }]] as const);
const SERVER_VERSION = 1;

type Plan = ReadonlyMap<string, readonly CropPlacementItem[]>;

function renderPlan(initialPlan: Plan = new Map()) {
  const invalidateBeds = vi.fn().mockResolvedValue(undefined);
  return renderHook(
    ({ cropsByBed }: { cropsByBed: Plan }) => {
      const draft = useLayoutPlantingDraft({
        today: '2026-12-25',
        cropsByBed,
        invalidateBeds,
        bedsById: BEDS
      });
      const history = useLayoutPlantingHistory(
        draft,
        draft.effectiveCropsByBed
      );
      const newCrops = draft.created.slice(0, 1);
      const form = useCropDetailsForm({
        state: useCropDetailsFormState(),
        selected: {
          cropIds: new Set(newCrops.map((crop) => crop.id)),
          crops: detailedCropsOf(newCrops, newCrops, new Map(), new Map())
        },
        today: SAVED_SOWING_DAY,
        correctCrops: history.correctCrops
      });
      return { draft, history, form };
    },
    { initialProps: { cropsByBed: initialPlan }, wrapper: StrictMode }
  );
}

type Result = ReturnType<typeof renderPlan>['result'];

function correctFirstNewCrop(result: Result): void {
  act(() => result.current.form.sowingDay.onChange(CORRECTED_SOWING_DAY));
  act(() => {
    result.current.form.apply();
  });
}

function changeFirstSowing(result: Result, sownHere: boolean): void {
  const [crop] = detailedCropsOf(
    result.current.draft.created.slice(0, 1),
    result.current.draft.created,
    new Map(),
    new Map()
  );
  act(() =>
    result.current.history.correctCrops([
      cropToCorrect({ crop, changes: { sownHere }, lostFields: [] })
    ])
  );
}

function firstNewCrop(result: Result) {
  const { growthStatus, sownHere } = result.current.draft.created[0];
  return { growthStatus, sownHere: Boolean(sownHere) };
}

function save(result: Result) {
  return act(() => result.current.draft.save());
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(batchUpdatePlantInstances).mockResolvedValue({ data: [] });
});

describe('useLayoutPlantingHistory - corrections of new crops', () => {
  it('redoes the correction of a crop that a partial save created', async () => {
    const { result, rerender } = renderPlan();
    act(() => {
      result.current.history.addCrops([
        buildLayoutCreateInput({ bedId: SAVED_BED, sownAt: SAVED_SOWING_DAY }),
        buildLayoutCreateInput({ bedId: FAILED_BED, sownAt: SAVED_SOWING_DAY })
      ]);
    });
    const [saved] = result.current.draft.created;
    correctFirstNewCrop(result);
    act(() => result.current.history.undo());
    vi.mocked(batchPlacePlantInstances)
      .mockResolvedValueOnce({ data: [buildPlantInstance({ id: saved.id })] })
      .mockRejectedValueOnce(new ApiError('failed', 500))
      .mockResolvedValue({ data: [] });
    await save(result);
    rerender({
      cropsByBed: new Map([
        [
          SAVED_BED,
          [
            buildCropPlacementItem({
              id: saved.id,
              bedId: SAVED_BED,
              version: SERVER_VERSION
            })
          ]
        ]
      ])
    });

    act(() => result.current.history.redo());
    await save(result);

    expect(vi.mocked(batchUpdatePlantInstances).mock.calls).toEqual([
      [
        {
          items: [
            {
              id: saved.id,
              version: SERVER_VERSION,
              sownAt: CORRECTED_SOWING_DAY
            }
          ]
        }
      ]
    ]);
  });

  it('gives a new crop its first day back in one step', () => {
    const { result } = renderPlan();
    act(() => {
      result.current.history.addCrops([
        buildLayoutCreateInput({ bedId: SAVED_BED, sownAt: SAVED_SOWING_DAY })
      ]);
    });
    correctFirstNewCrop(result);
    expect(result.current.draft.created[0].sownAt).toBe(CORRECTED_SOWING_DAY);

    act(() => result.current.history.undo());
    expect(result.current.draft.created[0].sownAt).toBe(SAVED_SOWING_DAY);

    act(() => result.current.history.redo());
    expect(result.current.draft.created[0].sownAt).toBe(CORRECTED_SOWING_DAY);
  });

  it('gives back the status chosen by hand before confirming the sowing', () => {
    const { result } = renderPlan();
    act(() => {
      result.current.history.addCrops([
        buildLayoutCreateInput({ bedId: SAVED_BED })
      ]);
    });
    const [{ id }] = result.current.draft.created;
    act(() => result.current.history.changeCropsStatus([id], 'seeded'));
    changeFirstSowing(result, true);
    const confirmed = { growthStatus: 'seeded', sownHere: true };
    expect(firstNewCrop(result)).toEqual(confirmed);

    act(() => result.current.history.undo());
    expect(firstNewCrop(result)).toEqual({
      growthStatus: 'seeded',
      sownHere: false
    });

    act(() => result.current.history.undo());
    expect(firstNewCrop(result)).toEqual({
      growthStatus: 'planted',
      sownHere: false
    });

    act(() => result.current.history.redo());
    act(() => result.current.history.redo());
    expect(firstNewCrop(result)).toEqual(confirmed);
  });

  it('keeps a new seed of a seedbed as seeded without its confirmation', () => {
    const { result } = renderPlan();
    act(() => {
      result.current.history.addCrops([
        buildLayoutCreateInput({ bedId: SEEDBED, sownHere: true })
      ]);
    });

    changeFirstSowing(result, false);
    expect(firstNewCrop(result)).toEqual({
      growthStatus: 'seeded',
      sownHere: false
    });

    act(() => result.current.history.undo());
    expect(firstNewCrop(result)).toEqual({
      growthStatus: 'seeded',
      sownHere: true
    });
  });

  it('keeps the confirmed sowing of a crop that is removed and restored', () => {
    const { result } = renderPlan();
    act(() => {
      result.current.history.addCrops([
        buildLayoutCreateInput({ bedId: SAVED_BED })
      ]);
    });
    const [{ id }] = result.current.draft.created;
    changeFirstSowing(result, true);
    const confirmed = { growthStatus: 'seeded', sownHere: true };

    act(() => result.current.history.removeCrops([id]));
    expect(result.current.draft.created).toEqual([]);
    act(() => result.current.history.undo());
    expect(firstNewCrop(result)).toEqual(confirmed);

    act(() => result.current.history.undo());
    act(() => result.current.history.undo());
    expect(result.current.draft.created).toEqual([]);
    act(() => result.current.history.redo());
    act(() => result.current.history.redo());
    expect(firstNewCrop(result)).toEqual(confirmed);
  });

  it('redoes a confirmed sowing after a save without touching the status', async () => {
    const { result, rerender } = renderPlan();
    act(() => {
      result.current.history.addCrops([
        buildLayoutCreateInput({ bedId: SAVED_BED }),
        buildLayoutCreateInput({ bedId: FAILED_BED })
      ]);
    });
    const [saved] = result.current.draft.created;
    changeFirstSowing(result, true);
    act(() => result.current.history.undo());
    vi.mocked(batchPlacePlantInstances)
      .mockResolvedValueOnce({ data: [buildPlantInstance({ id: saved.id })] })
      .mockRejectedValueOnce(new ApiError('failed', 500));
    await save(result);
    const planted = buildCropPlacementItem({
      id: saved.id,
      bedId: SAVED_BED,
      growthStatus: 'planted'
    });
    rerender({ cropsByBed: new Map([[SAVED_BED, [planted]]]) });

    act(() => result.current.history.redo());

    expect(result.current.draft.effectiveCropsByBed.get(SAVED_BED)).toEqual([
      expect.objectContaining({ sownHere: true, growthStatus: 'planted' })
    ]);
  });

  it('leaves nothing pending after undoing under StrictMode', () => {
    const { result } = renderPlan(
      new Map([
        [
          SAVED_BED,
          [buildCropPlacementItem({ id: 'crop-1', bedId: SAVED_BED })]
        ]
      ])
    );
    act(() => result.current.history.correctCrops([buildCropToCorrect()]));
    expect(result.current.draft.pendingCount).toBe(1);

    act(() => result.current.history.undo());

    expect(result.current.draft.pendingCount).toBe(0);
  });
});
