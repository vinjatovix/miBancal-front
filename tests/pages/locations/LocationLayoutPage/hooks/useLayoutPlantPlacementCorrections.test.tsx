import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  useLayoutPlantPlacement,
  type UseLayoutPlantPlacementParams
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantPlacement';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import {
  buildCropToCorrect,
  CORRECTED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } })
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  getAllPlantInstancesByBeds: vi.fn().mockResolvedValue({ data: [] })
}));

const BED_ID = 'bed-a';
const CROP_ID = 'crop-a1';

const beds = [buildResolvedBed({ id: BED_ID })];
const savedPlan: UseLayoutPlantPlacementParams = {
  beds,
  cropsByBed: new Map([
    [BED_ID, [buildCropPlacementItem({ id: CROP_ID, bedId: BED_ID })]]
  ])
};
const emptyPlan: UseLayoutPlantPlacementParams = {
  beds,
  cropsByBed: new Map([[BED_ID, []]])
};

function renderPlacement() {
  const queryClient = createTestQueryClient();
  return renderHook(useLayoutPlantPlacement, {
    initialProps: savedPlan,
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    )
  });
}

describe('useLayoutPlantPlacement with corrected crops', () => {
  it('forgets the correction of a missing crop only when the crops are loaded', () => {
    const { result, rerender } = renderPlacement();
    act(() =>
      result.current.correctCrops([buildCropToCorrect({ cropId: CROP_ID })], {
        sownAt: CORRECTED_SOWING_DAY
      })
    );
    expect(result.current.pendingCount).toBe(1);

    rerender({ ...emptyPlan, isLoadingCrops: true });
    rerender(savedPlan);
    expect(result.current.pendingCount).toBe(1);

    rerender(emptyPlan);
    rerender(savedPlan);
    expect(result.current.pendingCount).toBe(0);
  });
});
