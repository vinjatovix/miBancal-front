import { useEffect, useState, type RefObject } from 'react';

import { focusableElements } from './focusableElements';

export interface ScrollRegion {
  readonly hasMoreBelow: boolean;
  readonly needsTabStop: boolean;
}

function hasContentBelow(element: HTMLElement): boolean {
  return element.scrollTop + element.clientHeight < element.scrollHeight - 1;
}

function overflowsWithoutControls(element: HTMLElement): boolean {
  return (
    element.scrollHeight - 1 > element.clientHeight &&
    focusableElements(element).length === 0
  );
}

export function useScrollRegion(
  ref: RefObject<HTMLElement | null>,
  isActive = true
): ScrollRegion {
  const [hasMoreBelow, setHasMoreBelow] = useState(false);
  const [needsTabStop, setNeedsTabStop] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!isActive || !element) return;
    const update = () => {
      setHasMoreBelow(hasContentBelow(element));
      setNeedsTabStop(overflowsWithoutControls(element));
    };
    const sizes =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    const observeSizes = () => {
      sizes?.disconnect();
      sizes?.observe(element);
      for (const child of element.children) sizes?.observe(child);
      update();
    };
    const blocks = new MutationObserver(observeSizes);
    observeSizes();
    blocks.observe(element, { childList: true, subtree: true });
    element.addEventListener('scroll', update, { passive: true });
    return () => {
      element.removeEventListener('scroll', update);
      blocks.disconnect();
      sizes?.disconnect();
    };
  }, [ref, isActive]);

  return { hasMoreBelow, needsTabStop };
}
