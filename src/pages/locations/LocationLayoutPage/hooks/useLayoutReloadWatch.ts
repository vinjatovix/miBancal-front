import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import '../../../../i18n/messages/layoutSaving';
import { t } from '../../../../i18n/core/t';
import { useToastActions } from '../../../../shared/toast/useToast';
import { SAVE_PHASES, type SavePhase } from './interaction/savePhases';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { useSaveLock } from './interaction/useSaveLock';
import { refreshedDataReachesComponents } from './layoutBedInvalidation';
import { onLayoutRefreshed } from './layoutReload';

const PHASES_AWAITING_RELOAD: ReadonlySet<SavePhase> = new Set([
  SAVE_PHASES.savedAwaitingReload,
  SAVE_PHASES.failedAwaitingReload
]);

export function useLayoutReloadWatch(
  locationId: string,
  interaction: LayoutInteraction
): void {
  const queryClient = useQueryClient();
  const { showSuccessToast } = useToastActions();
  const { getState } = interaction;
  const saveLock = useSaveLock(interaction);

  useEffect(() => {
    const finishWait = () => {
      const { saving } = getState();
      if (!PHASES_AWAITING_RELOAD.has(saving)) return;
      saveLock.release();
      if (saving === SAVE_PHASES.savedAwaitingReload)
        showSuccessToast(t('layoutSaving.updated'));
    };
    return onLayoutRefreshed(queryClient, locationId, () => {
      void refreshedDataReachesComponents().then(finishWait);
    });
  }, [queryClient, locationId, getState, saveLock, showSuccessToast]);
}
