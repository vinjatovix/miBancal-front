import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useLayoutPlantPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantPlacement';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import { buildBrushState } from '../../../../fixtures/layoutInteractionFixtures';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { buildCropToCorrect } from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } })
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  getAllPlantInstancesByBeds: vi.fn().mockResolvedValue({ data: [] })
}));

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn(() => new Promise(() => undefined))
}));

const BED_ID = 'bed-a';
const CROP_ID = 'crop-a1';
const LOT_ID = 'lot-1';

const beds = [buildResolvedBed({ id: BED_ID })];
const cropsByBed = new Map([
  [BED_ID, [buildCropPlacementItem({ id: CROP_ID, bedId: BED_ID })]]
]);

function renderPlacement() {
  const queryClient = createTestQueryClient();
  const view = renderHook(
    () => {
      const interaction = useLayoutInteraction(buildBrushState());
      const placement = useLayoutPlantPlacement({
        locationId: 'loc-1',
        beds,
        cropsByBed,
        interaction
      });
      return { interaction, placement };
    },
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <ToastProvider>{children}</ToastProvider>
        </QueryClientProvider>
      )
    }
  );
  act(() =>
    view.result.current.placement.correctCrops([
      buildCropToCorrect({ cropId: CROP_ID, changes: { seedLotId: LOT_ID } })
    ])
  );
  return view;
}

function lock({ result }: ReturnType<typeof renderPlacement>): void {
  act(() =>
    result.current.interaction.dispatch({
      type: INTERACTION_EVENTS.savingStarted
    })
  );
}

describe('useLayoutPlantPlacement - locked plan', () => {
  it('keeps the pending changes and their history when it discards', () => {
    const view = renderPlacement();
    lock(view);

    act(() => view.result.current.placement.discardChanges());

    expect(view.result.current.placement.pendingCount).toBe(1);
    expect(view.result.current.placement.canUndo).toBe(true);
  });

  it('keeps the pending seed lot', () => {
    const view = renderPlacement();
    const before = view.result.current.placement.corrections;
    lock(view);

    act(() =>
      view.result.current.placement.replacePendingSeedLot(LOT_ID, null)
    );

    expect(before.get(CROP_ID)?.changes.seedLotId).toBe(LOT_ID);
    expect(view.result.current.placement.corrections).toEqual(before);
  });

  it('keeps the seeds and the lot of the next hole when a plant is chosen', () => {
    const view = renderPlacement();
    act(() => view.result.current.placement.holeSowing.setSeedsText('7'));
    act(() => view.result.current.placement.holeSowing.setSeedLotId(LOT_ID));
    lock(view);

    act(() =>
      view.result.current.placement.selectPalettePlant(buildPlantListItem())
    );

    expect(view.result.current.placement.activePlant).toBeNull();
    expect(view.result.current.placement.holeSowing.seedsText).toBe('7');
    expect(view.result.current.placement.holeSowing.seedLotId).toBe(LOT_ID);
  });
});
