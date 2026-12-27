import { useSyncExternalStore } from 'react';

import type { JournalLayout } from '../utils/journalRegion';

const SPLIT_VIEW_QUERY = '(min-width: 768px)';

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(SPLIT_VIEW_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function readLayout(): JournalLayout {
  return window.matchMedia(SPLIT_VIEW_QUERY).matches ? 'split' : 'tabs';
}

export function useIsSplitView(): JournalLayout {
  return useSyncExternalStore(subscribe, readLayout, () => 'tabs');
}
