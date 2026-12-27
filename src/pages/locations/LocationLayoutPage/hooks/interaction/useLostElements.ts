import { useEffect, useRef } from 'react';

import { INTERACTION_EVENTS } from './layoutInteractionTypes';
import { lostBetween, type PresentElements } from './lostElements';
import type { LayoutInteraction } from './useLayoutInteraction';

export interface UseLostElementsParams {
  readonly interaction: LayoutInteraction;
  readonly isSettled: boolean;
  readonly present: PresentElements;
  readonly onBedLost?: (bedId: string) => void;
}

export function useLostElements({
  interaction,
  isSettled,
  present,
  onBedLost
}: UseLostElementsParams): void {
  const { dispatch } = interaction;
  const settledRef = useRef<PresentElements | null>(null);

  useEffect(() => {
    if (!isSettled) return;
    const before = settledRef.current;
    settledRef.current = present;
    const lost = before && lostBetween(before, present);
    if (!lost) return;
    dispatch({ type: INTERACTION_EVENTS.elementsLost, ...lost });
    lost.bedIds.forEach((bedId) => onBedLost?.(bedId));
  }, [isSettled, present, dispatch, onBedLost]);
}
