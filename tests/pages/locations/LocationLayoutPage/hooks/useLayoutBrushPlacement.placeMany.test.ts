import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { unplacedStrokeOf } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useLayoutBrushPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutBrushPlacement';
import { buildUnplacedStrokeState } from '../../../../fixtures/layoutInteractionFixtures';
import { STROKE_BED } from '../../../../fixtures/placeManyFixtures';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';

describe('useLayoutBrushPlacement while placing marked crops', () => {
  it('does not take the stroke as its own', () => {
    const { result } = renderHook(() => {
      const interaction = useLayoutInteraction(buildUnplacedStrokeState());
      const brush = useLayoutBrushPlacement({
        isEnabled: true,
        beds: [STROKE_BED],
        cropsByBed: new Map(),
        activePlant: buildPlantListItem(),
        activeBedId: STROKE_BED.id,
        onAnnounceSuccess: vi.fn(),
        onAnnounceWarning: vi.fn(),
        onAnnounceError: vi.fn(),
        addCrops: vi.fn(),
        interaction,
        sowingDay: '2026-12-04'
      });
      return { interaction, brush };
    });

    expect(unplacedStrokeOf(result.current.interaction.state)).not.toBeNull();
    expect(result.current.brush.isDrawing).toBe(false);
    expect(result.current.brush.directrix).toBeNull();
  });
});
