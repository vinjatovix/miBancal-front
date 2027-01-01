import { useCallback, useEffect, useRef, useState } from 'react';

import type { TouchSheet } from './touchSheets';

type RegisterOpener = (button: HTMLButtonElement | null) => void;

interface FocusReturn {
  readonly sheet: TouchSheet;
}

export interface TouchSheetControls {
  readonly current: TouchSheet | null;
  readonly openerOf: (sheet: TouchSheet) => RegisterOpener;
  readonly open: (sheet: TouchSheet) => void;
  readonly close: () => void;
  readonly closeTowards: (sheet: TouchSheet) => void;
  readonly closeAtOpener: (sheet: TouchSheet) => void;
}

export function useTouchSheet(): TouchSheetControls {
  const [current, setCurrent] = useState<TouchSheet | null>(null);
  const [focusReturn, setFocusReturn] = useState<FocusReturn | null>(null);
  const openersRef = useRef(new Map<TouchSheet, HTMLButtonElement>());

  useEffect(() => {
    if (focusReturn) openersRef.current.get(focusReturn.sheet)?.focus();
  }, [focusReturn]);

  return {
    current,
    openerOf: useCallback(
      (sheet) => (button) => {
        if (button) openersRef.current.set(sheet, button);
        else openersRef.current.delete(sheet);
      },
      []
    ),
    open: setCurrent,
    close: useCallback(() => setCurrent(null), []),
    closeTowards: useCallback((sheet: TouchSheet) => {
      setCurrent(null);
      setFocusReturn({ sheet });
    }, []),
    closeAtOpener: useCallback((sheet: TouchSheet) => {
      openersRef.current.get(sheet)?.focus();
      setCurrent(null);
    }, [])
  };
}
