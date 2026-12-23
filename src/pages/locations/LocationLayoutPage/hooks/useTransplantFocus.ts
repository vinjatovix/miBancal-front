import { useCallback, useEffect, useRef, useState } from 'react';

export const TRANSPLANT_FOCUS_TARGETS = {
  button: 'button',
  selectionBar: 'selectionBar'
} as const;

export type TransplantFocusTarget =
  (typeof TRANSPLANT_FOCUS_TARGETS)[keyof typeof TRANSPLANT_FOCUS_TARGETS];

interface FocusRequest {
  readonly target: TransplantFocusTarget;
}

export function useTransplantFocus() {
  const transplantButtonRef = useRef<HTMLButtonElement>(null);
  const selectionBarRef = useRef<HTMLDivElement>(null);
  const [request, setRequest] = useState<FocusRequest | null>(null);

  useEffect(() => {
    if (!request) return;
    const target =
      request.target === TRANSPLANT_FOCUS_TARGETS.button
        ? transplantButtonRef
        : selectionBarRef;
    target.current?.focus();
  }, [request]);

  const focus = useCallback((target: TransplantFocusTarget | null) => {
    if (target) setRequest({ target });
  }, []);

  return { transplantButtonRef, selectionBarRef, focus };
}
