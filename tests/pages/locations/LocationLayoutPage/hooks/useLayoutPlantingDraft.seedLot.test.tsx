import { act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  CORRECTION_SIDES,
  type CorrectedValues
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { buildCorrectionTransition } from '../../../../fixtures/plantInstances/buildCropCorrection';
import {
  BED_A,
  renderCorrectedPlan,
  retire
} from '../../../../test-utils/correctedPlanDraft';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const REJECTED = 'rejected-lot';

function renderWithLot(to: CorrectedValues = { seedLotId: REJECTED }) {
  const { result } = renderCorrectedPlan();
  act(() =>
    result.current.correctCrops(
      [
        buildCorrectionTransition({
          cropId: 'a1',
          from: { seedLotId: null, variety: null },
          to
        })
      ],
      CORRECTION_SIDES.to
    )
  );
  return result;
}

describe('useLayoutPlantingDraft with a rejected lot in a correction', () => {
  it('replaces the lot of a corrected crop on the plan', () => {
    const result = renderWithLot();

    act(() => result.current.replacePendingSeedLot(REJECTED, 'new-lot'));

    expect(result.current.effectiveCorrections.get('a1')?.changes).toEqual({
      seedLotId: 'new-lot'
    });
    expect(
      result.current.effectiveCropsByBed.get(BED_A)?.map((c) => c.seedLotId)
    ).toEqual(['new-lot', undefined]);
  });

  it('replaces the lot of a corrected crop that will be retired', () => {
    const result = renderWithLot();
    retire(result, 'a1');

    act(() => result.current.replacePendingSeedLot(REJECTED, 'new-lot'));

    expect(result.current.effectiveCorrections.get('a1')?.changes).toEqual({
      seedLotId: 'new-lot'
    });
    expect(result.current.pendingCount).toBe(2);
  });

  it('forgets the lot and keeps the variety when no lot is chosen', () => {
    const result = renderWithLot({ seedLotId: REJECTED, variety: 'Raf' });

    act(() => result.current.replacePendingSeedLot(REJECTED, null));

    expect(result.current.effectiveCorrections.get('a1')?.changes).toEqual({
      variety: 'Raf'
    });
  });

  it('has nothing to save when the rejected lot was the only change', () => {
    const result = renderWithLot();

    act(() => result.current.replacePendingSeedLot(REJECTED, null));

    expect(result.current.hasChanges).toBe(false);
  });
});
