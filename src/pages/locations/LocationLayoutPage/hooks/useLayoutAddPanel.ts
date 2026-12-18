import { useCallback, useRef, useState, type RefObject } from 'react';

import type { AddOption } from '../components/layoutAddOptions';

export interface LayoutAddPanel {
  readonly panel: AddOption | null;
  readonly triggerRef: RefObject<HTMLButtonElement | null>;
  open(option: AddOption): void;
  close(): void;
}

export function useLayoutAddPanel(): LayoutAddPanel {
  const [panel, setPanel] = useState<AddOption | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const open = useCallback((option: AddOption) => {
    setPanel((current) => current ?? option);
  }, []);

  const close = useCallback(() => {
    setPanel(null);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  return {
    panel,
    triggerRef,
    open,
    close
  };
}
