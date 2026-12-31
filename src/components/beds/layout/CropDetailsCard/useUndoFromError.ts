import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

import type { CropFieldError } from './cropDetailsTypes';

interface UndoFromError {
  readonly cardRef: RefObject<HTMLElement | null>;
  readonly buttonRef: RefObject<HTMLButtonElement | null>;
  readonly undo: () => void;
}

const INVALID_FIELD = '[aria-invalid="true"]';
const CHOSEN_ORIGIN = 'input[type="radio"]:checked';
const FIRST_ORIGIN = 'input[type="radio"]:enabled';

function originOption(card: HTMLElement | null): HTMLElement | null {
  return (
    card?.querySelector<HTMLElement>(CHOSEN_ORIGIN) ??
    card?.querySelector<HTMLElement>(FIRST_ORIGIN) ??
    null
  );
}

export function useUndoFromError(
  error: CropFieldError | undefined,
  onUndo: () => void
): UndoFromError {
  const cardRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const undoneFieldRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const field = undoneFieldRef.current;
    if (!field || error) return;
    undoneFieldRef.current = null;
    (field.isConnected ? field : originOption(cardRef.current))?.focus();
  }, [error]);

  useEffect(() => {
    if (error?.takesFocus) {
      buttonRef.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [error]);

  const undo = () => {
    undoneFieldRef.current =
      cardRef.current?.querySelector<HTMLElement>(INVALID_FIELD) ?? null;
    onUndo();
  };

  return { cardRef, buttonRef, undo };
}
