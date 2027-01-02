import { useMutation } from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  createReminder,
  deleteReminder,
  getReminder,
  updateReminder
} from '../../../services/reminders.service';
import { ApiError } from '../../../shared/errors/ApiError';
import { PreconditionFailedError } from '../../../shared/errors/PreconditionFailedError';
import { reminderMutationKeys } from '../../../shared/reactQuery/reminderKeys';
import type {
  CreateReminderRequest,
  Reminder,
  UpdateReminderRequest
} from '../../../types/Reminder/Reminder';
import type { ReminderView } from '../utils/reminderView';
import { useReminderCache } from './useReminderCache';

interface UpdateVariables {
  readonly id: string;
  readonly view: ReminderView;
  readonly patch: UpdateReminderRequest;
}

interface DeleteVariables {
  readonly id: string;
  readonly view: ReminderView;
}

export interface ReminderMutations {
  readonly create: (request: CreateReminderRequest) => Promise<Reminder>;
  readonly update: (
    view: ReminderView,
    patch: UpdateReminderRequest
  ) => Promise<Reminder>;
  readonly remove: (view: ReminderView) => Promise<void>;
}

export function useReminderMutations(): ReminderMutations {
  const { invalidateLists, storeReminder, evictReminder, forgetMissing } =
    useReminderCache();

  const handleWriteError = useCallback(
    async (error: unknown, reminderId: string) => {
      if (
        error instanceof PreconditionFailedError ||
        (error instanceof ApiError && error.status === 412)
      ) {
        try {
          const fresh = await getReminder(reminderId);
          storeReminder(fresh);
        } catch {
          return;
        }
        return;
      }
      if (error instanceof ApiError && error.status === 403) {
        await invalidateLists();
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        await forgetMissing(reminderId);
      }
    },
    [storeReminder, forgetMissing, invalidateLists]
  );

  const createMutation = useMutation({
    mutationKey: reminderMutationKeys.all,
    mutationFn: (request: CreateReminderRequest) => createReminder(request),
    onSuccess: invalidateLists
  });

  const updateMutation = useMutation({
    mutationKey: reminderMutationKeys.all,
    mutationFn: ({ view, patch }: UpdateVariables) =>
      updateReminder(view.source, patch),
    onSuccess: async (reminder) => {
      storeReminder(reminder);
      await invalidateLists();
    },
    onError: (error, { view }) => handleWriteError(error, view.id)
  });

  const removeMutation = useMutation({
    mutationKey: reminderMutationKeys.all,
    mutationFn: ({ view }: DeleteVariables) => deleteReminder(view.source),
    onSuccess: async (_data, { view }) => {
      evictReminder(view.id);
      await invalidateLists();
    },
    onError: (error, { view }) => handleWriteError(error, view.id)
  });

  const { mutateAsync: createAsync } = createMutation;
  const { mutateAsync: updateAsync } = updateMutation;
  const { mutateAsync: removeAsync } = removeMutation;

  const create = useCallback(
    (request: CreateReminderRequest) => createAsync(request),
    [createAsync]
  );
  const update = useCallback(
    (view: ReminderView, patch: UpdateReminderRequest) =>
      updateAsync({ id: view.id, view, patch }),
    [updateAsync]
  );
  const remove = useCallback(
    (view: ReminderView) => removeAsync({ id: view.id, view }),
    [removeAsync]
  );

  return { create, update, remove };
}
