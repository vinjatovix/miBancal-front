import { useCallback, useMemo, useRef, type RefObject } from 'react';

import { useToastActions } from '../../../../shared/toast/useToast';

export interface LayoutFeedbackToasts {
  readonly showConflict: (message: string) => void;
  readonly dismissConflict: () => void;
  readonly showError: (error: unknown) => void;
  readonly dismissAll: () => void;
}

export function useLayoutFeedbackToasts(): LayoutFeedbackToasts {
  const toast = useToastActions();
  const conflictRef = useRef<string | null>(null);
  const errorRef = useRef<string | null>(null);

  const dismiss = useCallback(
    (ref: RefObject<string | null>) => {
      if (ref.current === null) return;
      toast.dismissToast(ref.current);
      ref.current = null;
    },
    [toast]
  );

  const showConflict = useCallback(
    (message: string) => {
      dismiss(conflictRef);
      conflictRef.current = toast.showToast({ message, variant: 'error' });
    },
    [toast, dismiss]
  );

  const showError = useCallback(
    (error: unknown) => {
      dismiss(errorRef);
      errorRef.current = toast.showErrorToast(error);
    },
    [toast, dismiss]
  );

  const dismissConflict = useCallback(() => dismiss(conflictRef), [dismiss]);

  const dismissAll = useCallback(() => {
    dismiss(conflictRef);
    dismiss(errorRef);
  }, [dismiss]);

  return useMemo(
    () => ({ showConflict, dismissConflict, showError, dismissAll }),
    [showConflict, dismissConflict, showError, dismissAll]
  );
}
