import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CORRECTION_SIDES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { LAYOUT_SAVE_RESULTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import {
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import {
  buildLayoutCreateInput,
  buildPlantInstance
} from '../../../../fixtures/plantInstances/buildPlantInstance';
import {
  BED_A,
  BED_B,
  correct,
  renderCorrectedPlan,
  RETIRED_DAY,
  retire,
  save,
  serverPlan
} from '../../../../test-utils/correctedPlanDraft';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedPlace = vi.mocked(batchPlacePlantInstances);
const mockedRemove = vi.mocked(batchRemovePlantInstances);
const mockedUpdate = vi.mocked(batchUpdatePlantInstances);

beforeEach(() => {
  vi.resetAllMocks();
  mockedPlace.mockResolvedValue({ data: [] });
  mockedRemove.mockResolvedValue(undefined);
  mockedUpdate.mockImplementation(async ({ items }) => ({
    data: items.map(({ id, version }) =>
      buildPlantInstance({ id, version: version + 1 })
    )
  }));
});

function callOrder(mock: { mock: { invocationCallOrder: number[] } }) {
  return mock.mock.invocationCallOrder;
}

describe('useLayoutPlantingDraft - saving corrections', () => {
  it('corrects, retires, updates and creates in this order', async () => {
    const { result, invalidateBeds } = renderCorrectedPlan();
    correct(result, 'a1', 'b1');
    retire(result, 'a1');
    act(() => result.current.moveCrop('b1', { x: 9, y: 9 }));
    act(() => {
      result.current.addCrops([buildLayoutCreateInput({ bedId: BED_A })]);
    });

    expect(await save(result)).toEqual({ kind: LAYOUT_SAVE_RESULTS.ok });

    const [corrected, updated] = callOrder(mockedUpdate);
    const [removed] = callOrder(mockedRemove);
    const [created] = callOrder(mockedPlace);
    const order = [corrected, removed, updated, created];
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(mockedUpdate.mock.calls).toEqual([
      [{ items: [{ id: 'a1', version: 3, sownAt: CORRECTED_SOWING_DAY }] }],
      [
        {
          items: [
            {
              id: 'b1',
              version: 3,
              sownAt: CORRECTED_SOWING_DAY,
              position: { x: 9, y: 9 }
            }
          ]
        }
      ]
    ]);
    expect(result.current.hasChanges).toBe(false);
    expect(invalidateBeds).toHaveBeenCalledTimes(1);
    expect(new Set(invalidateBeds.mock.calls[0][0])).toEqual(
      new Set([BED_A, BED_B])
    );
  });

  it('retires with the version that the correction returned', async () => {
    const { result } = renderCorrectedPlan();
    correct(result, 'a1');
    retire(result, 'a1', 'a2');

    await save(result);

    expect(mockedRemove).toHaveBeenCalledWith({
      items: [
        { id: 'a1', version: 4, reason: 'harvested', endedAt: RETIRED_DAY },
        { id: 'a2', version: 3, reason: 'harvested', endedAt: RETIRED_DAY }
      ]
    });
  });

  it('deletes a crop placed by mistake without sending its correction', async () => {
    const { result } = renderCorrectedPlan();
    correct(result, 'a1');
    act(() => result.current.removeCrops(['a1']));

    await save(result);

    expect(mockedUpdate).not.toHaveBeenCalled();
    expect(mockedRemove).toHaveBeenCalledTimes(1);
    expect(result.current.hasChanges).toBe(false);
  });

  it.each([
    ['a correction', SAVED_SOWING_DAY, CORRECTED_SOWING_DAY],
    ['the opposite correction', CORRECTED_SOWING_DAY, SAVED_SOWING_DAY]
  ])('retries %s with the reloaded version', async (_, from, to) => {
    mockedUpdate.mockRejectedValueOnce(new PreconditionFailedError());
    const { result, rerender } = renderCorrectedPlan();
    correct(result, 'a1');
    if (to === SAVED_SOWING_DAY) {
      act(() => result.current.discardChanges());
      act(() =>
        result.current.correctCrops(
          [
            {
              cropId: 'a1',
              cropName: 'Tomate',
              from: { sownAt: to },
              to: { sownAt: from },
              dates: {
                sownAt: to,
                plantedAt: null,
                arrivedAt: null,
                lastTransplantAt: null
              },
              version: 3
            }
          ],
          CORRECTION_SIDES.from
        )
      );
    }
    expect(await save(result)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.preconditionFailed
    });

    rerender({
      cropsByBed: serverPlan(7),
      cropDetailsById: new Map([
        ['a1', buildCropDetails({ sownAt: from, version: 7 })]
      ])
    });
    expect(await save(result)).toEqual({ kind: LAYOUT_SAVE_RESULTS.ok });

    expect(mockedUpdate).toHaveBeenLastCalledWith({
      items: [{ id: 'a1', version: 7, sownAt: to }]
    });
  });
});
