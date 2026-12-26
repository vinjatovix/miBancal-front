import { useCallback, useEffect, useRef, useState } from 'react';

export interface LoadMoreFocusOptions {
  readonly visibleIds: readonly string[];
  readonly loadNextIds: () => Promise<readonly string[]>;
  readonly focusItem: (id: string) => boolean;
  readonly announceAdded: (count: number) => string;
}

export interface LoadMoreFocus {
  readonly announcement: string;
  readonly loadMore: () => Promise<void>;
}

export function useLoadMoreFocus({
  visibleIds,
  loadNextIds,
  focusItem,
  announceAdded
}: LoadMoreFocusOptions): LoadMoreFocus {
  const [announcement, setAnnouncement] = useState('');
  const focusTargetRef = useRef<string | null>(null);

  const loadMore = useCallback(async () => {
    const known = new Set(visibleIds);
    const loadedIds = await loadNextIds();
    const added = loadedIds.filter((id) => !known.has(id));
    focusTargetRef.current = added[0] ?? null;
    setAnnouncement(announceAdded(added.length));
  }, [visibleIds, loadNextIds, announceAdded]);

  useEffect(() => {
    const target = focusTargetRef.current;
    if (target && focusItem(target)) focusTargetRef.current = null;
  }, [announcement, visibleIds, focusItem]);

  return { announcement, loadMore };
}
