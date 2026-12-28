import { useSyncExternalStore } from 'react';

import { JOURNAL_LAYOUTS, type JournalLayout } from '../utils/journalRegion';

const SPLIT_VIEW_QUERY = '(min-width: 768px)';

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(SPLIT_VIEW_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function readLayout(): JournalLayout {
  return window.matchMedia(SPLIT_VIEW_QUERY).matches
    ? JOURNAL_LAYOUTS.split
    : JOURNAL_LAYOUTS.tabs;
}

export function useIsSplitView(): JournalLayout {
  return useSyncExternalStore(
    subscribe,
    readLayout,
    () => JOURNAL_LAYOUTS.tabs
  );
}
