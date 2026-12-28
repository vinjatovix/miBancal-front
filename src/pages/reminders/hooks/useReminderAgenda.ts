import {
  skipToken,
  useInfiniteQuery,
  type InfiniteData,
  type UseInfiniteQueryResult
} from '@tanstack/react-query';
import { useMemo } from 'react';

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
import { toReminderView, type ReminderView } from '../utils/reminderView';

export interface UseReminderAgendaReturn {
  readonly query: UseInfiniteQueryResult<InfiniteData<ReminderListPage>>;
  readonly views: readonly ReminderView[];
  readonly groups: readonly AgendaGroup[];
}

function nextPage(lastPage: ReminderListPage): number | undefined {
  const { page, totalPages } = lastPage.pagination;
  return page < totalPages ? page + 1 : undefined;
}

export function useReminderAgenda(
  filters: AgendaFilters | undefined,
  today: string,
  locationsById?: ReadonlyMap<string, Location>
): UseReminderAgendaReturn {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const username = user?.username;

  const query = useInfiniteQuery({
    queryKey: reminderKeys.list(userId, filters ?? {}),
    queryFn: filters
      ? ({ pageParam }) =>
          getReminderPage(toReminderListRequest(filters, pageParam))
      : skipToken,
    initialPageParam: 1,
    getNextPageParam: nextPage,
    enabled: Boolean(userId),
    ...REMINDER_QUERY_DEFAULTS
  });

  const pages = query.data?.pages;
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
