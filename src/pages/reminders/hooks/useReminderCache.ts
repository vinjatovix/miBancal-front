import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useAuth } from '../../../shared/auth/useAuth';
import { bedKeys } from '../../../shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../shared/reactQuery/locationKeys';
import { reminderKeys } from '../../../shared/reactQuery/reminderKeys';
import type {
  Reminder,
  ReminderListPage
} from '../../../types/Reminder/Reminder';
import {
  removeReminderFromPages,
  replaceReminderInPages
} from '../utils/reminderCache';

export interface ReminderCache {
  readonly invalidateLists: () => Promise<void>;
  readonly invalidateLog: () => Promise<void>;
  readonly storeReminder: (reminder: Reminder) => void;
  readonly evictReminder: (reminderId: string) => void;
  readonly forgetMissing: (reminderId: string) => Promise<void>;
}

export function useReminderCache(): ReminderCache {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const invalidateLists = useCallback(
    () =>
      queryClient.invalidateQueries({ queryKey: reminderKeys.lists(userId) }),
    [queryClient, userId]
  );

  const invalidateLog = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: cultivationLogKeys.lists(userId)
      }),
    [queryClient, userId]
  );

  const storeReminder = useCallback(
    (reminder: Reminder) => {
      queryClient.setQueriesData<InfiniteData<ReminderListPage>>(
        { queryKey: reminderKeys.lists(userId) },
        (data) => replaceReminderInPages(data, reminder)
      );
    },
    [queryClient, userId]
  );

  const evictReminder = useCallback(
    (reminderId: string) => {
      queryClient.setQueriesData<InfiniteData<ReminderListPage>>(
        { queryKey: reminderKeys.lists(userId) },
        (data) => removeReminderFromPages(data, reminderId)
      );
    },
    [queryClient, userId]
  );

  const forgetMissing = useCallback(
    async (reminderId: string) => {
      evictReminder(reminderId);
      await Promise.all([
        invalidateLists(),
        queryClient.invalidateQueries({ queryKey: locationKeys.lists(userId) }),
        queryClient.invalidateQueries({ queryKey: bedKeys.withCrops(userId) })
      ]);
    },
    [evictReminder, invalidateLists, queryClient, userId]
  );

  return {
    invalidateLists,
    invalidateLog,
    storeReminder,
    evictReminder,
    forgetMissing
  };
}
