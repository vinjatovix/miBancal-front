import type { LayoutPlanNoticeContent } from '../../../../components/beds/layout/LayoutPlanNotice';
import '../../../../i18n/messages/layoutSaving';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import { useDelayedFlag } from '../../../../shared/hooks/useDelayedFlag';
import {
  isSaveInProgress,
  SAVE_PHASES,
  type SavePhase
} from './interaction/savePhases';

const IN_PROGRESS_DELAY_MS = 400;
const SLOW_DELAY_MS = 10_000;

export interface PlanReloadStatus {
  readonly hasFailed: boolean;
  readonly retry: () => void;
}

export interface UseLayoutPlanNoticeParams {
  readonly phase: SavePhase;
  readonly hasPendingChanges: boolean;
  readonly reload: PlanReloadStatus;
}

function outdatedPlanKey({
  phase,
  hasPendingChanges,
  reload
}: UseLayoutPlanNoticeParams): I18nKey | null {
  if (phase === SAVE_PHASES.savedAwaitingReload)
    return 'layoutSaving.saved_outdated';
  const isOutdated =
    phase === SAVE_PHASES.failedAwaitingReload ||
    (phase === SAVE_PHASES.idle && reload.hasFailed);
  if (!isOutdated) return null;
  return hasPendingChanges
    ? 'layoutSaving.pending_outdated'
    : 'layoutSaving.outdated';
}

function useSavingKey(phase: SavePhase): I18nKey | null {
  const isSaving = isSaveInProgress(phase);
  const isNoticeable = useDelayedFlag(isSaving, IN_PROGRESS_DELAY_MS);
  const isSlow = useDelayedFlag(isSaving, SLOW_DELAY_MS);
  if (isSlow) return 'layoutSaving.slow';
  return isNoticeable ? 'layoutSaving.in_progress' : null;
}

export function useLayoutPlanNotice(
  params: UseLayoutPlanNoticeParams
): LayoutPlanNoticeContent | null {
  const savingKey = useSavingKey(params.phase);
  if (savingKey) return { text: t(savingKey) };
  const key = outdatedPlanKey(params);
  return key && { text: t(key), onRetry: params.reload.retry };
}
