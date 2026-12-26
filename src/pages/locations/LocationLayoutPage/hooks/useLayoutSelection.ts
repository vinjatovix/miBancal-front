import { useCallback, useMemo } from 'react';

import { ITEM_KINDS } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  INTERACTION_EVENTS,
  type ItemSelection
} from './interaction/layoutInteractionTypes';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';

const NOTHING_SELECTED: ItemSelection = { kind: ITEM_KINDS.none };

export interface LayoutSelection {
  readonly selectedId: string | null;
  readonly selectedGreenhouseId: string | null;
  readonly setSelectedId: (id: string | null) => void;
  readonly selectGreenhouse: (id: string | null) => void;
}

export function useLayoutSelection({
  state,
  dispatch
}: LayoutInteraction): LayoutSelection {
  const { item } = state;

  const select = useCallback(
    (item: ItemSelection) =>
      dispatch({ type: INTERACTION_EVENTS.itemSelected, item }),
    [dispatch]
  );

  const setSelectedId = useCallback(
    (id: string | null) =>
      select(id ? { kind: ITEM_KINDS.bed, id } : NOTHING_SELECTED),
    [select]
  );

  const selectGreenhouse = useCallback(
    (id: string | null) =>
      select(id ? { kind: ITEM_KINDS.greenhouse, id } : NOTHING_SELECTED),
    [select]
  );

  return useMemo(
    () => ({
      selectedId: item.kind === ITEM_KINDS.bed ? item.id : null,
      selectedGreenhouseId:
        item.kind === ITEM_KINDS.greenhouse ? item.id : null,
      setSelectedId,
      selectGreenhouse
    }),
    [item, setSelectedId, selectGreenhouse]
  );
}
