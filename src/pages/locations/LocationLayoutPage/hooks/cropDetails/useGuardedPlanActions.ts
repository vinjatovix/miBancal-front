import { useEffect } from 'react';

import {
  runPlanAction,
  type PlanAction,
  type PlanCommands,
  type RequestPlanAction
} from './planActions';
import type { CropDetailsForm } from './useCropDetailsForm';
import { NO_QUESTION, type UnappliedDetails } from './useUnappliedDetails';

interface UseGuardedPlanActionsParams {
  readonly unapplied: Pick<UnappliedDetails, 'question' | 'setQuestion'>;
  readonly form: Pick<CropDetailsForm, 'hasUnapplied' | 'apply' | 'discard'>;
  readonly commands: PlanCommands;
  readonly onApplyFailed: () => void;
}

export interface GuardedPlanActions {
  readonly isAsking: boolean;
  readonly request: RequestPlanAction;
  readonly apply: () => void;
  readonly discard: () => void;
  readonly cancel: () => void;
}

export function useGuardedPlanActions({
  unapplied: { question, setQuestion },
  form,
  commands,
  onApplyFailed
}: UseGuardedPlanActionsParams): GuardedPlanActions {
  const { asked, approved } = question;

  useEffect(() => {
    if (!approved) return;
    setQuestion(NO_QUESTION);
    runPlanAction(approved, commands);
  }, [approved, commands, setQuestion]);

  const request = (action: PlanAction) => {
    if (form.hasUnapplied) setQuestion({ asked: action, approved: null });
    else runPlanAction(action, commands);
  };
  const cancel = () => setQuestion(NO_QUESTION);
  const approve = () => setQuestion({ asked: null, approved: asked });

  const apply = () => {
    if (form.apply()) {
      approve();
      return;
    }
    cancel();
    onApplyFailed();
  };

  const discard = () => {
    form.discard();
    approve();
  };

  return { isAsking: asked !== null, request, apply, discard, cancel };
}
