import { useCallback, type SetStateAction } from 'react';

import { selectedCropIdsOf } from './interactionView';
import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import type { LayoutInteraction } from './useLayoutInteraction';

type SelectedCropIds = ReadonlySet<string>;

export function useSelectedCropIds({
  state,
  getState,
  dispatch
}: LayoutInteraction) {
  const setSelectedCropIds = useCallback(
    (update: SetStateAction<SelectedCropIds>) =>
      dispatch({
        type: INTERACTION_EVENTS.cropsSelected,
        ids:
          typeof update === 'function'
            ? update(selectedCropIdsOf(getState()))
            : update
      }),
    [getState, dispatch]
  );
  return { selectedCropIds: selectedCropIdsOf(state), setSelectedCropIds };
}
