import { useEffect } from 'react';

import {
  PLAN_ACTIONS,
  runPlanAction,
  type PlanAction,
  type PlanCommands,
  type RequestPlanAction
} from './planActions';
import type { CropDetailsForm } from './useCropDetailsForm';
import type { UnappliedDetails } from './useUnappliedDetails';

interface UseGuardedPlanActionsParams {
  readonly unapplied: Pick<
    UnappliedDetails,
    'requested' | 'request' | 'clearRequested'
  >;
  readonly form: Pick<
    CropDetailsForm,
    'hasUnapplied' | 'correctedCropIds' | 'apply' | 'discard'
  >;
  readonly commands: PlanCommands;
  readonly onApplyFailed: () => void;
}

function includesUndo(actions: readonly PlanAction[]): boolean {
  return actions.some(({ kind }) => kind === PLAN_ACTIONS.undo);
}

export function useGuardedPlanActions({
  unapplied: { requested, request, clearRequested },
  form,
  commands,
  onApplyFailed
}: UseGuardedPlanActionsParams): RequestPlanAction {
  const { hasUnapplied, correctedCropIds, apply, discard } = form;

  useEffect(() => {
    if (requested.length === 0) return;
    if (!hasUnapplied) {
      clearRequested();
      requested.forEach((action) => runPlanAction(action, commands));
      return;
    }
    const isUndo = includesUndo(requested);
    const isApplied = apply();
    if (isApplied && (!isUndo || correctedCropIds.size > 0)) return;
    clearRequested();
    if (isApplied) return;
    if (isUndo) discard();
    else onApplyFailed();
  }, [
    requested,
    clearRequested,
    hasUnapplied,
    correctedCropIds,
    apply,
    discard,
    commands,
    onApplyFailed
  ]);

  return (action) => {
    if (hasUnapplied) request(action);
    else runPlanAction(action, commands);
  };
}
