import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useLayoutPlantPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantPlacement';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import {
  buildBrushState,
  buildSelectState
} from '../../../../fixtures/layoutInteractionFixtures';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } })
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  getAllPlantInstancesByBeds: vi.fn().mockResolvedValue({ data: [] })
}));

vi.mock('../../../../../src/services/plants.service', async () => {
  const { buildCursorPreviewPlant } =
    await import('../../../../fixtures/plants/buildCursorPreviewPlant');
  return {
    getPlantById: vi.fn((id: string) =>
      Promise.resolve(buildCursorPreviewPlant(id))
    )
  };
});

const bed = buildResolvedBed({
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  position: { x: 0, y: 0 }
});

const crop = buildCropPlacementItem({
  id: 'crop-a1',
  bedId: 'bed-a',
  position: { x: 50, y: 50 },
  vitalRadius: 10
});

const plant = buildPlantListItem({ id: 'plant-1' });
const cropsByBed = new Map([['bed-a', [crop]]]);
const SOWING = buildBrushState();

function setup() {
  const queryClient = createTestQueryClient();
  return renderHook(
    () => {
      const interaction = useLayoutInteraction(SOWING);
      const placement = useLayoutPlantPlacement({
        locationId: 'loc-1',
        beds: [bed],
        cropsByBed,
        activeBedId: 'bed-a',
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
}

describe('useLayoutPlantPlacement with the state of the layout', () => {
  it('writes the tool, the pattern, the plant and the selection in it', () => {
    const { result } = setup();

    act(() => {
      const { placement } = result.current;
      placement.setToolMode(PLANTING_TOOLS.select);
      placement.setBrushPattern(BRUSH_PATTERNS.doubleRow);
      placement.selectPalettePlant(plant);
      placement.selectCrop('crop-a1');
    });

    expect(result.current.interaction.state).toEqual(
      buildSelectState({
        brushPattern: BRUSH_PATTERNS.doubleRow,
        plant,
        selectedCropIds: new Set(['crop-a1'])
      })
    );
  });

  it('reads the tool, the pattern, the plant and the selection from it', () => {
    const { result } = setup();

    act(() => {
      const { dispatch } = result.current.interaction;
      dispatch({ type: INTERACTION_EVENTS.plantChosen, plant });
      dispatch({ type: INTERACTION_EVENTS.selectToolChosen });
      dispatch({
        type: INTERACTION_EVENTS.patternChosen,
        pattern: BRUSH_PATTERNS.doubleRow
      });
      dispatch({
        type: INTERACTION_EVENTS.cropsSelected,
        ids: new Set(['crop-a1'])
      });
    });

    expect(result.current.placement).toMatchObject({
      toolMode: PLANTING_TOOLS.select,
      brushPattern: BRUSH_PATTERNS.doubleRow,
      activePlantId: 'plant-1',
      selectedCropId: 'crop-a1'
    });
  });

  it('hands over the same state for the transplant', () => {
    const { result } = setup();

    expect(result.current.placement.interaction).toBe(
      result.current.interaction
    );
  });

  it('proposes the seeds per hole of the plant chosen in it', async () => {
    const { result } = setup();
    expect(result.current.placement.holeSowing.seedsText).toBe('1');

    act(() =>
      result.current.interaction.dispatch({
        type: INTERACTION_EVENTS.plantChosen,
        plant
      })
    );

    await waitFor(() =>
      expect(result.current.placement.holeSowing.seedsText).toBe('2')
    );
  });
});
