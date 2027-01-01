import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  CORRECTION_SIDES,
  type CropDetailsById
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { MISTAKE_REMOVAL } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import { useLayoutPlantingDraft } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import {
  buildCorrectionTransition,
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import {
  buildCropPlacementItem,
  buildLayoutCreateInput
} from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const BED_ID = 'bed-1';
const CROP_ID = 'crop-1';
const CROPS = new Map([
  [
    BED_ID,
    [
      buildCropPlacementItem({
        id: CROP_ID,
        bedId: BED_ID,
        enteredAt: SAVED_SOWING_DAY
      })
    ]
  ]
]);
const invalidateBeds = vi.fn().mockResolvedValue(undefined);

function renderDraft(cropDetailsById?: CropDetailsById) {
  return renderHook(
    (props: { cropDetailsById?: CropDetailsById }) =>
      useLayoutPlantingDraft({
        cropsByBed: CROPS,
        invalidateBeds,
        today: '2026-12-25',
        ...props
      }),
    { initialProps: { cropDetailsById } }
  );
}

type Result = ReturnType<typeof renderDraft>['result'];

function correct(result: Result, cropId = CROP_ID): void {
  act(() =>
    result.current.correctCrops(
      [buildCorrectionTransition({ cropId })],
      CORRECTION_SIDES.to
    )
  );
}

function crops(result: Result) {
  return result.current.effectiveCropsByBed.get(BED_ID) ?? [];
}

describe('useLayoutPlantingDraft - corrections', () => {
  it('counts a corrected crop once and shows its new day', () => {
    const { result } = renderDraft();

    correct(result);

    expect(result.current.pendingCount).toBe(1);
    expect(result.current.hasChanges).toBe(true);
    expect(crops(result)[0]).toMatchObject({ sownAt: CORRECTED_SOWING_DAY });
  });

  it('stops counting a crop whose day goes back to the saved one', () => {
    const { result } = renderDraft();
    correct(result);

    act(() =>
      result.current.correctCrops(
        [buildCorrectionTransition()],
        CORRECTION_SIDES.from
      )
    );

    expect(result.current.hasChanges).toBe(false);
  });

  it('counts the correction and the move of the same crop', () => {
    const { result } = renderDraft();
    correct(result);

    act(() => result.current.moveCrop(CROP_ID, { x: 1, y: 2 }));

    expect(result.current.pendingCount).toBe(2);
    expect(crops(result)[0]).toMatchObject({
      position: { x: 1, y: 2 },
      sownAt: CORRECTED_SOWING_DAY
    });
  });

  it('keeps the correction of a harvested crop', () => {
    const { result } = renderDraft();
    correct(result);

    act(() =>
      result.current.removeCrops([CROP_ID], {
        reason: 'harvested',
        endedAt: SAVED_SOWING_DAY
      })
    );

    expect(result.current.pendingCount).toBe(2);
  });

  it('hides the correction of a crop deleted by mistake until it is restored', () => {
    const { result } = renderDraft();
    correct(result);
    const [corrected] = crops(result);

    act(() => result.current.removeCrops([CROP_ID], MISTAKE_REMOVAL));
    expect(result.current.pendingCount).toBe(1);

    act(() => result.current.restoreCrops([corrected]));
    expect(result.current.pendingCount).toBe(1);
    expect(crops(result)[0]).toMatchObject({ sownAt: CORRECTED_SOWING_DAY });
  });

  it('forgets the corrections when the changes are discarded', () => {
    const { result } = renderDraft();
    correct(result);

    act(() => result.current.discardChanges());

    expect(result.current.hasChanges).toBe(false);
    expect(crops(result)[0].sownAt).toBeUndefined();
  });

  it('corrects a new crop inside its creation', () => {
    const { result } = renderDraft();
    let newId = '';
    act(() => {
      newId = result.current.addCrops([
        buildLayoutCreateInput({ bedId: BED_ID })
      ])[0];
    });

    correct(result, newId);

    expect(result.current.pendingCount).toBe(1);
    expect(crops(result).find(({ id }) => id === newId)).toMatchObject({
      isNew: true,
      sownAt: CORRECTED_SOWING_DAY
    });
  });

  it('stops counting a correction whose starting value changed elsewhere', () => {
    const { result, rerender } = renderDraft();
    correct(result);

    rerender({
      cropDetailsById: new Map([
        [CROP_ID, buildCropDetails({ sownAt: '2026-12-10' })]
      ])
    });

    expect(result.current.hasChanges).toBe(false);
  });
});
