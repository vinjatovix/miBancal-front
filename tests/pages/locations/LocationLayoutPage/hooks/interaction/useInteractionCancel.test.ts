import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POINTER_KINDS } from '../../../../../../src/components/beds/layout/utils/pointerThreshold';
import {
  itemGestureOf,
  selectedCropIdsOf,
  sowingGestureOf
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import type { LayoutInteractionState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useInteractionCancel } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useInteractionCancel';
import { useLayoutInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useBedDrag } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useBedDrag';
import { EDIT_ACTIONS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditHistory';
import {
  buildBedRotationState,
  buildBrushState,
  buildItemDragState,
  buildMarqueeState,
  buildPositionState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildMarqueeGesture } from '../../../../../fixtures/interactionGestureFixtures';

const MOVED = { position: { x: 40, y: 0 }, rotation: 0 };

function setUp(initialState: LayoutInteractionState) {
  const placeBed = vi.fn();
  const pushHistory = vi.fn();
  const { result } = renderHook(() => {
    const interaction = useLayoutInteraction(initialState);
    const bedDrag = useBedDrag({
      interaction,
      placedBeds: [],
      gridSnapEnabled: false,
      neighborSnapEnabled: false,
      currentPlacement: () => MOVED,
      placeBed,
      pushHistory
    });
    const cancelGesture = useInteractionCancel({
      interaction,
      cancelPendingPresses: bedDrag.cancelBedPress,
      endBedDrag: bedDrag.endBedDrag
    });
    return { interaction, bedDrag, cancelGesture };
  });
  return { result, placeBed, pushHistory };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useInteractionCancel', () => {
  it('cancels a sowing gesture without writing to the draft', () => {
    const { result, placeBed, pushHistory } = setUp(
      buildMarqueeState({
        gesture: buildMarqueeGesture({ previousSelection: new Set(['crop-1']) })
      })
    );

    act(() => result.current.cancelGesture());

    const { state } = result.current.interaction;
    expect(sowingGestureOf(state)).toBeNull();
    expect(selectedCropIdsOf(state)).toEqual(new Set(['crop-1']));
    expect(placeBed).not.toHaveBeenCalled();
    expect(pushHistory).not.toHaveBeenCalled();
  });

  it('keeps the position of a dragged bed and records its history step', () => {
    const { result, placeBed, pushHistory } = setUp(buildItemDragState());

    act(() => result.current.cancelGesture());

    expect(itemGestureOf(result.current.interaction.state)).toBeNull();
    expect(placeBed).not.toHaveBeenCalled();
    expect(pushHistory).toHaveBeenCalledExactlyOnceWith({
      type: EDIT_ACTIONS.moveBed,
      bedId: 'bed-1',
      from: { position: { x: 0, y: 0 }, rotation: 0 },
      to: MOVED
    });
  });

  it('keeps the rotation of a bed without recording history', () => {
    const { result, placeBed, pushHistory } = setUp(buildBedRotationState());

    act(() => result.current.cancelGesture());

    expect(itemGestureOf(result.current.interaction.state)).toBeNull();
    expect(placeBed).not.toHaveBeenCalled();
    expect(pushHistory).not.toHaveBeenCalled();
  });

  it.each([
    ['positioning', buildPositionState()],
    ['sowing', buildBrushState()]
  ])('does nothing while %s without a gesture', (_mode, state) => {
    const { result, pushHistory } = setUp(state);

    act(() => result.current.cancelGesture());

    expect(result.current.interaction.state).toBe(state);
    expect(pushHistory).not.toHaveBeenCalled();
  });

  it('drops a pending long press', () => {
    const { result } = setUp(buildPositionState());

    act(() =>
      result.current.bedDrag.beginBedDrag('bed-1', POINTER_KINDS.touch)
    );
    act(() => result.current.cancelGesture());
    act(() => vi.runAllTimers());

    expect(itemGestureOf(result.current.interaction.state)).toBeNull();
  });
});
