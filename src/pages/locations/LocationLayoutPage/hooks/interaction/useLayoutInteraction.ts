import { useCallback, useMemo, useRef, useState } from 'react';

import {
  INITIAL_INTERACTION_STATE,
  reduceInteraction
} from './layoutInteractionReducer';
import type {
  LayoutInteractionEvent,
  LayoutInteractionState
} from './layoutInteractionTypes';

export interface LayoutInteraction {
  readonly state: LayoutInteractionState;
  readonly getState: () => LayoutInteractionState;
  readonly dispatch: (event: LayoutInteractionEvent) => void;
}

export function useLayoutInteraction(
  initialState: LayoutInteractionState = INITIAL_INTERACTION_STATE
): LayoutInteraction {
  const [state, setState] = useState(initialState);
  const latestState = useRef(state);

  const getState = useCallback(() => latestState.current, []);

  const dispatch = useCallback((event: LayoutInteractionEvent) => {
    const next = reduceInteraction(latestState.current, event);
    if (next === latestState.current) return;
    latestState.current = next;
    setState(next);
  }, []);

  return useMemo(
    () => ({ state, getState, dispatch }),
    [state, getState, dispatch]
  );
}

export function useSharedInteraction(
  shared: LayoutInteraction | undefined,
  localInitialState?: LayoutInteractionState
): LayoutInteraction {
  const local = useLayoutInteraction(localInitialState);
  return shared ?? local;
}
