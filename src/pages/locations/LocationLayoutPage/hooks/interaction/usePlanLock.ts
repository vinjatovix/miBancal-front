import { useCallback } from 'react';

import { isPlanLocked } from './planSaving';
import type { LayoutInteraction } from './useLayoutInteraction';

export function usePlanLock({
  getState
}: Pick<LayoutInteraction, 'getState'>): () => boolean {
  return useCallback(() => isPlanLocked(getState()), [getState]);
}
