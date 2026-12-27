import { useEffect, useRef, type RefObject } from 'react';

import type { CropFieldError } from './cropDetailsTypes';

export function useErrorFocus<T extends HTMLElement>(
  error: CropFieldError | undefined
): RefObject<T | null> {
  const fieldRef = useRef<T>(null);
  useEffect(() => {
    if (error?.takesFocus) fieldRef.current?.focus();
  }, [error]);
  return fieldRef;
}
