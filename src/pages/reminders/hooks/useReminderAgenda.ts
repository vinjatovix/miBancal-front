import {
  skipToken,
  useInfiniteQuery,
  type InfiniteData,
  type UseInfiniteQueryResult
} from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';

import { getReminderPage } from '../../../services/reminders.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { REMINDER_QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import { reminderKeys } from '../../../shared/reactQuery/reminderKeys';
import type { Location } from '../../../types/Location/Location';
import type { ReminderListPage } from '../../../types/Reminder/Reminder';
import {
  DEFAULT_AGENDA_STATUS,
  toReminderListRequest,
  type AgendaFilters
} from '../utils/agendaFilters';
import {
  dedupeById,
  groupAgenda,
  type AgendaGroup
} from '../utils/agendaGroups';
import {
  AGENDA_MAX_POLLING_ATTEMPTS,
  AGENDA_POLLING_INTERVAL_MS,
  hasAgendaChanged,
  type ReminderComparisonItem
} from '../utils/agendaPolling';
import { toReminderView, type ReminderView } from '../utils/reminderView';

export interface UseReminderAgendaOptions {
  readonly syncToken?: string;
  readonly referenceReminders?: readonly ReminderComparisonItem[];
}

export interface UseReminderAgendaReturn {
  readonly query: UseInfiniteQueryResult<InfiniteData<ReminderListPage>>;
  readonly views: readonly ReminderView[];
  readonly groups: readonly AgendaGroup[];
}

export const processedSyncTokens = new Set<string>();

function nextPage(lastPage: ReminderListPage): number | undefined {
  const { page, totalPages } = lastPage.pagination;
  return page < totalPages ? page + 1 : undefined;
}

export function useReminderAgenda(
  filters: AgendaFilters | undefined,
  today: string,
  locationsById?: ReadonlyMap<string, Location>,
  options?: UseReminderAgendaOptions
): UseReminderAgendaReturn {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const username = user?.username;

  const syncToken = options?.syncToken;
  const referenceReminders = options?.referenceReminders;

  const [prevToken, setPrevToken] = useState(syncToken);
  const [isPolling, setIsPolling] = useState(() =>
    Boolean(syncToken && !processedSyncTokens.has(syncToken))
  );

  if (syncToken !== prevToken) {
    setPrevToken(syncToken);
    setIsPolling(Boolean(syncToken && !processedSyncTokens.has(syncToken)));
  }

  const attemptsRef = useRef(0);
  const lastEvaluatedUpdatedAtRef = useRef(0);

  const query = useInfiniteQuery({
    queryKey: reminderKeys.list(userId, filters ?? {}),
    queryFn: filters
      ? ({ pageParam }) =>
          getReminderPage(toReminderListRequest(filters, pageParam))
      : skipToken,
    initialPageParam: 1,
    getNextPageParam: nextPage,
    enabled: Boolean(userId),
    ...REMINDER_QUERY_DEFAULTS,
    staleTime: isPolling ? 0 : REMINDER_QUERY_DEFAULTS.staleTime,
    refetchInterval: isPolling ? AGENDA_POLLING_INTERVAL_MS : false
  });

  const { refetch, dataUpdatedAt, isFetching } = query;
  const refetchRef = useRef(refetch);
  const dataUpdatedAtRef = useRef(dataUpdatedAt);
  const isFetchingRef = useRef(isFetching);

  useEffect(() => {
    refetchRef.current = refetch;
    dataUpdatedAtRef.current = dataUpdatedAt;
    isFetchingRef.current = isFetching;
  });

  useEffect(() => {
    if (!syncToken || processedSyncTokens.has(syncToken)) {
      return;
    }

    attemptsRef.current = 0;
    lastEvaluatedUpdatedAtRef.current = dataUpdatedAtRef.current;

    if (dataUpdatedAtRef.current > 0 && !isFetchingRef.current) {
      void refetchRef.current();
    }

    return () => {
      processedSyncTokens.add(syncToken);
      setIsPolling(false);
    };
  }, [syncToken]);

  const pages = query.data?.pages;
  const currentReminders = useMemo(
    () =>
      dedupeById(pages ?? []).map((reminder) => ({
        id: reminder.id,
        status: reminder.status,
        scheduledDate: reminder.scheduledDate
      })),
    [pages]
  );

  useEffect(() => {
    if (!isPolling || !syncToken || processedSyncTokens.has(syncToken)) {
      return;
    }
    if (isFetching || dataUpdatedAt <= lastEvaluatedUpdatedAtRef.current) {
      return;
    }
    lastEvaluatedUpdatedAtRef.current = dataUpdatedAt;
    attemptsRef.current += 1;

    const changed = hasAgendaChanged(
      referenceReminders ?? [],
      currentReminders
    );

    if (changed || attemptsRef.current >= AGENDA_MAX_POLLING_ATTEMPTS) {
      processedSyncTokens.add(syncToken);
      setIsPolling(false);
    }
  }, [
    isPolling,
    syncToken,
    referenceReminders,
    currentReminders,
    isFetching,
    dataUpdatedAt
  ]);
  const views = useMemo(
    () =>
      dedupeById(pages ?? []).map((reminder) =>
        toReminderView(reminder, locationsById, username)
      ),
    [pages, locationsById, username]
  );
  const status = filters?.status ?? DEFAULT_AGENDA_STATUS;
  const groups = useMemo(
    () => groupAgenda(views, today, status),
    [views, today, status]
  );

  return { query, views, groups };
}
