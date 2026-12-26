import { useEffect, useLayoutEffect, useRef } from 'react';

import type { JournalLayout } from '../utils/journalRegion';
import type { JournalTab } from '../utils/journalSearch';

export function useTabScrollMemory(
  tab: JournalTab,
  layout: JournalLayout
): void {
  const positions = useRef<Partial<Record<JournalTab, number>>>({});
  const shownTab = useRef(tab);

  useEffect(() => {
    if (layout !== 'tabs') return;
    const rememberScroll = () => {
      positions.current[shownTab.current] = window.scrollY;
    };
    window.addEventListener('scroll', rememberScroll, { passive: true });
    return () => window.removeEventListener('scroll', rememberScroll);
  }, [layout]);

  useLayoutEffect(() => {
    const previous = shownTab.current;
    shownTab.current = tab;
    if (layout !== 'tabs' || previous === tab) return;
    window.scrollTo(0, positions.current[tab] ?? 0);
  }, [tab, layout]);
}
