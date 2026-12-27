import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LAYOUT_MODES } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { INTERACTION_EVENTS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useLayoutInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import {
  buildBrushState,
  buildReadState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem({ id: 'plant-1' });

function setup(initialState = buildReadState()) {
  let renders = 0;
  const utils = renderHook(() => {
    renders += 1;
    return useLayoutInteraction(initialState);
  });
  return { ...utils, renderCount: () => renders };
}

describe('useLayoutInteraction', () => {
  it('starts in read mode by default', () => {
    const { result } = renderHook(() => useLayoutInteraction());

    expect(result.current.state).toEqual(buildReadState());
  });

  it('applies each dispatch over the result of the previous one', () => {
    const { result } = setup();

    act(() => {
      result.current.dispatch({
        type: INTERACTION_EVENTS.modeChanged,
        mode: LAYOUT_MODES.plants
      });
      result.current.dispatch({ type: INTERACTION_EVENTS.plantChosen, plant });
      result.current.dispatch({ type: INTERACTION_EVENTS.selectToolChosen });
    });

    expect(result.current.state).toEqual(buildSelectState({ plant }));
  });

  it('reads the new state before the next render', () => {
    const { result } = setup();
    const { dispatch, getState, state } = result.current;

    act(() => {
      dispatch({
        type: INTERACTION_EVENTS.modeChanged,
        mode: LAYOUT_MODES.plants
      });
      expect(getState()).toEqual(buildBrushState());
      expect(result.current.state).toBe(state);
    });

    expect(result.current.state).toBe(getState());
  });

  it('keeps the identity of dispatch and getState between renders', () => {
    const { result } = setup();
    const { dispatch, getState } = result.current;

    act(() =>
      dispatch({
        type: INTERACTION_EVENTS.modeChanged,
        mode: LAYOUT_MODES.position
      })
    );

    expect(result.current.dispatch).toBe(dispatch);
    expect(result.current.getState).toBe(getState);
  });

  it('does not render again for an event without effect', () => {
    const { result, renderCount } = setup();
    const before = renderCount();

    act(() =>
      result.current.dispatch({ type: INTERACTION_EVENTS.plantReleased })
    );

    expect(renderCount()).toBe(before);
  });
});
