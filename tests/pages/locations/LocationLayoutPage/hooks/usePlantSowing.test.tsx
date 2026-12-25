import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import '../../../../../src/i18n/messages/beds';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { usePlantSowing } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/usePlantSowing';
import { getPlantById } from '../../../../../src/services/plants.service';
import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../../src/shared/toast/toastStore';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildBrushState } from '../../../../fixtures/layoutInteractionFixtures';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildPlant } from '../../../../fixtures/plants/buildPlant';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { createProvidersWrapper } from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn()
}));

const BED: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};
const SPACING = {
  ...buildPlantListItem().traits,
  spacingCm: { min: 20, max: 40 }
};
const TOMATO = buildPlantListItem({ id: 'plant-1', traits: SPACING });
const PEPPER = buildPlantListItem({ id: 'plant-2', traits: SPACING });

async function renderSowing(crops: readonly CropPlacementItem[] = []) {
  const cropsByBed = new Map([[BED.id, crops]]);
  const { result } = renderHook(
    () =>
      usePlantSowing({
        interaction: useLayoutInteraction(buildBrushState({ plant: TOMATO })),
        toolMode: PLANTING_TOOLS.brush,
        beds: [BED],
        activeBedId: null,
        cropsByBed,
        evaluateStored: () => ({ hasCollision: false, isOutOfBounds: false }),
        history: { addCrop: vi.fn(), addCrops: vi.fn(() => []) },
        onAnnounceError: vi.fn(),
        onClearSelection: vi.fn()
      }),
    { wrapper: createProvidersWrapper(createTestQueryClient()) }
  );
  await waitFor(() => expect(result.current.holeSowing.isLoading).toBe(false));
  return result;
}

function drawRow(result: Awaited<ReturnType<typeof renderSowing>>): void {
  act(() => result.current.brush.setBrushPattern(BRUSH_PATTERNS.singleRow));
  act(() => result.current.brush.handlePointerDown({ x: 10, y: 50 }));
  act(() => result.current.brush.handlePointerMove({ x: 90, y: 50 }));
  act(() => result.current.brush.handlePointerUp());
}

function toastVariants(): readonly string[] {
  return toastStore.getSnapshot().map((toast) => toast.variant);
}

describe('usePlantSowing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlantById).mockImplementation(async (id) =>
      buildPlant({ id })
    );
  });

  it('forgets the seeds and the lot of the previous plant', async () => {
    const result = await renderSowing();
    const proposedSeeds = result.current.holeSowing.seedsText;
    act(() => result.current.holeSowing.setSeedsText('17'));
    act(() => result.current.holeSowing.setSeedLotId('lot-1'));

    act(() => result.current.selectPalettePlant(PEPPER));
    await waitFor(() =>
      expect(result.current.holeSowing.isLoading).toBe(false)
    );

    expect(result.current.palette.activePlantId).toBe('plant-2');
    expect(result.current.holeSowing.seedsText).toBe(proposedSeeds);
    expect(result.current.holeSowing.seedLotId).toBeNull();
  });

  it('confirms a whole row with a success toast', async () => {
    const result = await renderSowing();

    drawRow(result);

    expect(toastVariants()).toEqual([TOAST_VARIANTS.success]);
  });

  it('warns with a toast when a crop of the row does not fit', async () => {
    const obstacle = buildCropPlacementItem({
      bedId: BED.id,
      position: { x: 31, y: 50 },
      vitalRadius: 10
    });
    const result = await renderSowing([obstacle]);

    drawRow(result);

    expect(toastVariants()).toEqual([TOAST_VARIANTS.warning]);
  });
});
