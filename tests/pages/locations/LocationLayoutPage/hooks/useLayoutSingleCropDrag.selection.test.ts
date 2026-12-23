import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POINTER_KINDS } from '../../../../../src/components/beds/layout/utils/pointerThreshold';
import {
  selectedCropIdsOf,
  sowingGestureOf
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useLayoutSingleCropDrag } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutSingleCropDrag';
import { buildBrushState } from '../../../../fixtures/layoutInteractionFixtures';

const PREVIOUS: ReadonlySet<string> = new Set(['crop-2']);
const NO_BEDS = new Map();

function setUp() {
  return renderHook(() => {
    const interaction = useLayoutInteraction(
      buildBrushState({ selectedCropIds: PREVIOUS })
    );
    const drag = useLayoutSingleCropDrag({
      bedsById: NO_BEDS,
      cropsByBed: NO_BEDS,
      evaluateStored: vi.fn(),
      moveCrop: vi.fn(),
      setPreview: vi.fn(),
      onSelectSingleCrop: (cropId) =>
        interaction.dispatch({
          type: INTERACTION_EVENTS.cropsSelected,
          ids: new Set([cropId])
        }),
      onAnnounceError: vi.fn(),
      interaction
    });
    return { interaction, drag };
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useLayoutSingleCropDrag - selection before the press', () => {
  it.each([POINTER_KINDS.mouse, POINTER_KINDS.touch])(
    'restores it when a %s drag is cancelled',
    (pointer) => {
      const { result } = setUp();
      act(() => result.current.drag.beginCropDrag('crop-1', 'bed-1', pointer));
      act(() => vi.runAllTimers());
      const { interaction } = result.current;
      expect(sowingGestureOf(interaction.state)).not.toBeNull();
      expect(selectedCropIdsOf(interaction.state)).toEqual(new Set(['crop-1']));

      act(() =>
        interaction.dispatch({ type: INTERACTION_EVENTS.gestureCancelled })
      );

      expect(selectedCropIdsOf(result.current.interaction.state)).toEqual(
        PREVIOUS
      );
    }
  );

  it('starts no drag when a long press is reset', () => {
    const { result } = setUp();
    act(() =>
      result.current.drag.beginCropDrag('crop-1', 'bed-1', POINTER_KINDS.touch)
    );

    act(() => result.current.drag.resetCropDrag());
    act(() => vi.runAllTimers());

    expect(sowingGestureOf(result.current.interaction.state)).toBeNull();
  });
});
