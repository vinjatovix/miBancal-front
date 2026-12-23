import { useCallback } from 'react';

import type { LayoutMode } from '../../../../../components/beds/layout/utils/layoutTypes';
import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import type { LayoutInteraction } from './useLayoutInteraction';

export function useInteractionMode({ state, dispatch }: LayoutInteraction) {
  const setMode = useCallback(
    (mode: LayoutMode) =>
      dispatch({ type: INTERACTION_EVENTS.modeChanged, mode }),
    [dispatch]
  );
  return { mode: state.activity.mode, setMode };
}
