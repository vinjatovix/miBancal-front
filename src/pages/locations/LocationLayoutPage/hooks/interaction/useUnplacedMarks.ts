import { useEffect, useRef } from 'react';

import { ITEM_KINDS } from '../../../../../components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../types/PlantInstance/brushSelectionTypes';
import { selectedCropIdsOf } from './interactionView';
import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import { sowingToolOf } from './layoutInteractionReducer';
import { withoutIds } from './sowingWork';
import type { LayoutInteraction } from './useLayoutInteraction';

type UnplacedByBed = ReadonlyMap<string, readonly { readonly id: string }[]>;

export interface UseUnplacedMarksParams {
  readonly interaction: LayoutInteraction;
  readonly isSettled: boolean;
  readonly unplacedByBed: UnplacedByBed;
}

function bedsWithMarks(
  unplacedByBed: UnplacedByBed,
  selectedCropIds: ReadonlySet<string>
): readonly string[] {
  return [...unplacedByBed]
    .filter(([, crops]) => crops.some(({ id }) => selectedCropIds.has(id)))
    .map(([bedId]) => bedId);
}

function unplacedOutside(
  unplacedByBed: UnplacedByBed,
  keptBedId: string | null
): ReadonlySet<string> {
  return new Set(
    [...unplacedByBed]
      .filter(([bedId]) => bedId !== keptBedId)
      .flatMap(([, crops]) => crops.map(({ id }) => id))
  );
}

export function useUnplacedMarks({
  interaction,
  isSettled,
  unplacedByBed
}: UseUnplacedMarksParams): void {
  const { state, dispatch } = interaction;
  const markedBedRef = useRef<string | null>(null);
  const isBrushing = sowingToolOf(state) === PLANTING_TOOLS.brush;
  const selectedCropIds = selectedCropIdsOf(state);
  const activeBedId = state.item.kind === ITEM_KINDS.bed ? state.item.id : null;

  useEffect(() => {
    if (!isSettled) return;
    const marked = isBrushing
      ? bedsWithMarks(unplacedByBed, selectedCropIds)
      : [];
    const keptBedId =
      [markedBedRef.current, activeBedId, ...marked].find(
        (bedId) => bedId !== null && marked.includes(bedId)
      ) ?? null;
    markedBedRef.current = keptBedId;
    const ids = withoutIds(
      selectedCropIds,
      unplacedOutside(unplacedByBed, keptBedId)
    );
    if (ids === selectedCropIds) return;
    dispatch({ type: INTERACTION_EVENTS.cropsSelected, ids });
  }, [
    isSettled,
    isBrushing,
    unplacedByBed,
    selectedCropIds,
    activeBedId,
    dispatch
  ]);
}
