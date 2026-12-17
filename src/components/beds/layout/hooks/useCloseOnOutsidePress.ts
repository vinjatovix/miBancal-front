import { useEffect, type RefObject } from 'react';

export function useCloseOnOutsidePress(
  rootRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  close: () => void
): void {
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        close();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, close, rootRef]);
}
