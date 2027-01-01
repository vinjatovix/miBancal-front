import { useCallback, type SetStateAction } from 'react';

import {
  PLAN_ACTIONS,
  type RequestPlanAction
} from './cropDetails/planActions';
import { selectedCropIdsOf } from './interaction/interactionView';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';

type SelectedCropIds = ReadonlySet<string>;

export interface SelectionHold {
  readonly isHeld: boolean;
  readonly request: RequestPlanAction;
}

function hasSameIds(a: SelectedCropIds, b: SelectedCropIds): boolean {
  return a.size === b.size && [...a].every((id) => b.has(id));
}

export function useSelectionRequest(
  { getState }: LayoutInteraction,
  setSelectedCropIds: (update: SetStateAction<SelectedCropIds>) => void,
  hold: SelectionHold | undefined
) {
  return useCallback(
    (update: SetStateAction<SelectedCropIds>) => {
      if (!hold?.isHeld) {
        setSelectedCropIds(update);
        return;
      }
      const current = selectedCropIdsOf(getState());
      const ids = typeof update === 'function' ? update(current) : update;
      if (!hasSameIds(ids, current)) {
        hold.request({ kind: PLAN_ACTIONS.changeSelection, ids });
      }
    },
    [getState, setSelectedCropIds, hold]
  );
}
