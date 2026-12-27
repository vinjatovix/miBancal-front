import type { RefObject } from 'react';

import { useScrollRegion } from './useScrollRegion';

export function useOverflowHint(ref: RefObject<HTMLElement | null>): boolean {
  return useScrollRegion(ref).hasMoreBelow;
}
