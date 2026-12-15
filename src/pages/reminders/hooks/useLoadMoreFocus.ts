import type {
  FetchNextPageOptions,
  InfiniteData,
  InfiniteQueryObserverResult
} from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '../../../i18n/core/t';
import type { ReminderListPage } from '../../../types/Reminder/Reminder';
import { dedupeById } from '../utils/agendaGroups';
import { focusReminderCard } from '../utils/reminderFocus';
import type { ReminderView } from '../utils/reminderView';

type FetchNextPage = (
  options?: FetchNextPageOptions
) => Promise<InfiniteQueryObserverResult<InfiniteData<ReminderListPage>>>;

export interface LoadMoreFocus {
  readonly announcement: string;
  readonly loadMore: () => Promise<void>;
}

export function useLoadMoreFocus(
  views: readonly ReminderView[],
  fetchNextPage: FetchNextPage
): LoadMoreFocus {
  const [announcement, setAnnouncement] = useState('');
  const focusTargetRef = useRef<string | null>(null);

  const loadMore = useCallback(async () => {
    const visibleIds = new Set(views.map((view) => view.id));
    const result = await fetchNextPage();
    const added = dedupeById(result.data?.pages ?? []).filter(
      (reminder) => !visibleIds.has(reminder.id)
    );
    focusTargetRef.current = added[0]?.id ?? null;
    setAnnouncement(t('reminder.loadMore.added', { count: added.length }));
  }, [views, fetchNextPage]);

  useEffect(() => {
    const target = focusTargetRef.current;
    if (target && focusReminderCard(target)) focusTargetRef.current = null;
  }, [announcement, views]);

  return { announcement, loadMore };
}
