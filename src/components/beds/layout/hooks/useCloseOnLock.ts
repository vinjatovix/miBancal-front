import { useEffect, useRef, type RefObject } from 'react';

import { useIsControlLocked } from '../../../../shared/hooks/controlLock';

export function useCloseOnLock(
  menuRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  close: (returnFocus: boolean) => void
): void {
  const isLocked = useIsControlLocked();
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!isLocked || !isOpen) return;
    const hasFocus = menuRef.current?.contains(document.activeElement) ?? false;
    closeRef.current(hasFocus);
  }, [isLocked, isOpen, menuRef]);
}
