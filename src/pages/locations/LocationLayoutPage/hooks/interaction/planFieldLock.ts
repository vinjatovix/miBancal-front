import type { CropFieldLock } from '../../../../../components/beds/layout/CropDetailsCard/cropFieldLock';
import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import type { LayoutInteractionState } from './layoutInteractionTypes';
import { isPlanLocked } from './planSaving';
import { SAVE_PHASES } from './savePhases';

export function planFieldLock(
  state: Pick<LayoutInteractionState, 'saving'> | undefined
): CropFieldLock | undefined {
  if (!isPlanLocked(state)) return undefined;
  const isOnlyReloadPending = state?.saving === SAVE_PHASES.savedAwaitingReload;
  return {
    reason: t(
      isOnlyReloadPending ? 'cropDetails.saved_outdated' : 'cropDetails.saving'
    ),
    keepsFocus: true
  };
}
