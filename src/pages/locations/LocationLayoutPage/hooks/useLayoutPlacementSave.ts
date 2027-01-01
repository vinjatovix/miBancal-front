import { useCallback, useMemo } from 'react';

import { canStartSaving } from './interaction/planSaving';
import { SAVE_PHASES } from './interaction/savePhases';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { useSaveLock } from './interaction/useSaveLock';
import { LAYOUT_RELOADS, type LayoutReload } from './layoutReload';
import {
  useLayoutSaveMutation,
  type LayoutSaveRequest,
  type UseLayoutSaveMutationParams,
  type UseLayoutSaveMutationReturn
} from './useLayoutSaveMutation';

export interface UseLayoutPlacementSaveParams extends Omit<
  UseLayoutSaveMutationParams,
  'onReloaded'
> {
  readonly interaction: LayoutInteraction;
  readonly onSaved: () => void;
}

export interface UseLayoutPlacementSaveReturn extends Omit<
  UseLayoutSaveMutationReturn,
  'save' | 'showConflict'
> {
  readonly save: (
    request: LayoutSaveRequest | null,
    blockingMessage: string | null
  ) => Promise<void>;
}

export function useLayoutPlacementSave({
  interaction,
  onSaved,
  ...params
}: UseLayoutPlacementSaveParams): UseLayoutPlacementSaveReturn {
  const { getState } = interaction;
  const { etag } = params;
  const lock = useSaveLock(interaction);

  const handleSaved = useCallback(() => {
    onSaved();
    lock.release();
  }, [onSaved, lock]);

  const handleReloaded = useCallback(
    (reload: LayoutReload) => {
      if (reload === LAYOUT_RELOADS.refreshed) lock.release();
      else lock.moveTo(SAVE_PHASES.failedAwaitingReload);
    },
    [lock]
  );

  const {
    save: send,
    showConflict,
    ...conflicts
  } = useLayoutSaveMutation({
    ...params,
    onSaved: handleSaved,
    onReloaded: handleReloaded
  });
  const { serverMarks, clearServerMarks, dismissConflict } = conflicts;

  const save = useCallback<UseLayoutPlacementSaveReturn['save']>(
    async (request, blockingMessage) => {
      if (!request || etag === '' || !canStartSaving(getState())) return;
      if (blockingMessage) {
        showConflict(blockingMessage);
        return;
      }
      lock.start();
      try {
        await send(request);
      } finally {
        lock.releaseIfInterrupted();
      }
    },
    [etag, getState, lock, send, showConflict]
  );

  return useMemo(
    () => ({ save, serverMarks, clearServerMarks, dismissConflict }),
    [save, serverMarks, clearServerMarks, dismissConflict]
  );
}
