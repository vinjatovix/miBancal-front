import { useCallback, useMemo, useState } from 'react';

import type { SelectionHold } from '../useSelectionRequest';
import type { PlanAction } from './planActions';
import {
  EMPTY_FORM,
  hasTouchedFields,
  useCropDetailsFormState
} from './useCropDetailsFormState';

const NO_ACTIONS: readonly PlanAction[] = [];

export function useUnappliedDetails() {
  const formState = useCropDetailsFormState();
  const { form, setForm } = formState;
  const [requested, setRequested] = useState(NO_ACTIONS);
  const isHeld = hasTouchedFields(form);

  const request = useCallback(
    (action: PlanAction) => setRequested((prev) => [...prev, action]),
    []
  );
  const clearRequested = useCallback(() => setRequested(NO_ACTIONS), []);
  const selectionHold = useMemo(
    (): SelectionHold => ({ isHeld, request }),
    [isHeld, request]
  );
  const discardForm = useCallback(() => setForm(EMPTY_FORM), [setForm]);

  return {
    formState,
    requested,
    request,
    clearRequested,
    selectionHold,
    discardForm
  };
}

export type UnappliedDetails = ReturnType<typeof useUnappliedDetails>;
