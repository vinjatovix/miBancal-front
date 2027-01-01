import { useEffect } from 'react';

import { PLANTING_TOOLS } from '../../../../../types/PlantInstance/brushSelectionTypes';
import { selectedCropIdsOf } from './interactionView';
import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import { sowingToolOf } from './layoutInteractionReducer';
import { withoutIds } from './sowingWork';
import type { LayoutInteraction } from './useLayoutInteraction';

export interface UseUnplacedMarksParams {
  readonly interaction: LayoutInteraction;
  readonly isSettled: boolean;
  readonly unplacedByBed: ReadonlyMap<
    string,
    readonly { readonly id: string }[]
  >;
  readonly bedIdByCrop: ReadonlyMap<string, string>;
}

export function useUnplacedMarks({
  interaction,
  isSettled,
  unplacedByBed,
  bedIdByCrop
}: UseUnplacedMarksParams): void {
  const isBrushing = sowingToolOf(interaction.state) === PLANTING_TOOLS.brush;

  useEffect(() => {
    if (!isSettled || isBrushing) return;
    const { getState, dispatch } = interaction;
    const selectedCropIds = selectedCropIdsOf(getState());
    const unplacedIds = new Set(
      [...unplacedByBed.values()].flat().map(({ id }) => id)
    );
    const ids = withoutIds(selectedCropIds, unplacedIds);
    if (ids === selectedCropIds) return;
    dispatch({ type: INTERACTION_EVENTS.cropsSelected, ids, bedIdByCrop });
  }, [interaction, isSettled, isBrushing, unplacedByBed, bedIdByCrop]);
}
