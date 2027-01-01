import { useCallback, useLayoutEffect, useRef } from 'react';

import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import { isGestureInProgress } from './interaction/interactionView';
import { isPlanLocked } from './interaction/planSaving';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { layoutRebase } from './placementRebase';
import type { LayoutDraft } from './useLayoutDraft';
import type { LayoutEditHistory } from './useLayoutEditHistory';

export interface UseLayoutRebaseParams {
  readonly layout: LocationLayoutResponse;
  readonly interaction: Pick<LayoutInteraction, 'state'>;
  readonly draft: Pick<LayoutDraft, 'placements' | 'rebase'>;
  readonly history: Pick<LayoutEditHistory, 'rebase'>;
  readonly onRebased: () => void;
}

export type HasPendingIn = (layout: LocationLayoutResponse) => boolean;

export function useLayoutRebase({
  layout,
  interaction,
  draft,
  history,
  onRebased
}: UseLayoutRebaseParams): HasPendingIn {
  const baseRef = useRef(layout);
  const { placements, rebase: rebaseDraft } = draft;
  const { rebase: rebaseHistory } = history;
  const isPaused =
    isPlanLocked(interaction.state) || isGestureInProgress(interaction.state);

  useLayoutEffect(() => {
    if (isPaused || baseRef.current === layout) return;
    const rebase = layoutRebase(baseRef.current, layout);
    baseRef.current = layout;
    rebaseDraft(rebase.placements);
    rebaseHistory(rebase);
    onRebased();
  }, [isPaused, layout, rebaseDraft, rebaseHistory, onRebased]);

  return useCallback(
    (current) =>
      layoutRebase(baseRef.current, current).placements(placements).size > 0,
    [placements]
  );
}
