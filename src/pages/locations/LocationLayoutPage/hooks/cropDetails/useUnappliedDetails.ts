import { useCallback, useMemo, useState } from 'react';

import type { SelectionHold } from '../useSelectionRequest';
import { PLAN_ACTIONS, type PlanAction } from './planActions';
import {
  EMPTY_FORM,
  hasTouchedFields,
  useCropDetailsFormState
} from './useCropDetailsFormState';

interface PlanQuestion {
  readonly asked: PlanAction | null;
  readonly approved: PlanAction | null;
}

export const NO_QUESTION: PlanQuestion = { asked: null, approved: null };

export function useUnappliedDetails() {
  const formState = useCropDetailsFormState();
  const { form, setForm } = formState;
  const [question, setQuestion] = useState(NO_QUESTION);
  const isHeld = hasTouchedFields(form);

  const selectionHold = useMemo(
    (): SelectionHold => ({
      isHeld,
      request: (ids) =>
        setQuestion({
          asked: { kind: PLAN_ACTIONS.changeSelection, ids },
          approved: null
        })
    }),
    [isHeld]
  );
  const discardForm = useCallback(() => setForm(EMPTY_FORM), [setForm]);

  return { formState, question, setQuestion, selectionHold, discardForm };
}

export type UnappliedDetails = ReturnType<typeof useUnappliedDetails>;
