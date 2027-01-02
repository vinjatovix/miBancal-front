import { useMutation } from '@tanstack/react-query';
import { useCallback } from 'react';

import { getReminderCompletion } from '../../../services/reminderCompletion.service';
import { reminderMutationKeys } from '../../../shared/reactQuery/reminderKeys';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import type {
  CompleteReminderRequest,
  ReminderCompletion
} from '../../../types/Reminder/ReminderCompletion';
import {
  ATTEMPT_RESULTS,
  attemptCompletion,
  attemptCorrection,
  attemptUndo,
  type CompletionAttempt,
  type CorrectionAttempt,
  type UndoAttempt
} from '../utils/completionAttempts';
import type { ReminderView } from '../utils/reminderView';
import { useReminderCache } from './useReminderCache';

const ONE_AFTER_ANOTHER = { id: 'reminder-completion' } as const;

interface ViewVariables {
  readonly id: string;
  readonly view: ReminderView;
}

interface CompleteVariables extends ViewVariables {
  readonly request: CompleteReminderRequest;
}

interface CorrectVariables extends CompleteVariables {
  readonly recorded: readonly CultivationLogEntry[];
}

export interface CompletionMutations {
  readonly complete: (
    view: ReminderView,
    request: CompleteReminderRequest
  ) => Promise<CompletionAttempt>;
  readonly correct: (
    view: ReminderView,
    request: CompleteReminderRequest,
    recorded: readonly CultivationLogEntry[]
  ) => Promise<CorrectionAttempt>;
  readonly undo: (view: ReminderView) => Promise<UndoAttempt>;
  readonly read: (view: ReminderView) => Promise<ReminderCompletion>;
}

export function useCompletionMutations(): CompletionMutations {
  const { storeReminder, invalidateLists, invalidateLog, forgetMissing } =
    useReminderCache();

  const settle = useCallback(
    (
      attempt: CompletionAttempt | CorrectionAttempt | UndoAttempt,
      { id }: ViewVariables
    ) => {
      if (attempt.kind === ATTEMPT_RESULTS.missing) {
        void forgetMissing(id);
        return;
      }
      const reminder =
        attempt.kind === ATTEMPT_RESULTS.failed
          ? attempt.current
          : attempt.reminder;
      if (reminder) storeReminder(reminder);
      void invalidateLists();
      void invalidateLog();
    },
    [storeReminder, invalidateLists, invalidateLog, forgetMissing]
  );

  const { mutateAsync: completeAsync } = useMutation({
    mutationKey: reminderMutationKeys.all,
    scope: ONE_AFTER_ANOTHER,
    mutationFn: ({ view, request }: CompleteVariables) =>
      attemptCompletion(view.source, request),
    onSuccess: settle
  });
  const { mutateAsync: correctAsync } = useMutation({
    mutationKey: reminderMutationKeys.all,
    scope: ONE_AFTER_ANOTHER,
    mutationFn: ({ view, request, recorded }: CorrectVariables) =>
      attemptCorrection(view.source, request, recorded),
    onSuccess: settle
  });
  const { mutateAsync: undoAsync } = useMutation({
    mutationKey: reminderMutationKeys.all,
    scope: ONE_AFTER_ANOTHER,
    mutationFn: ({ view }: ViewVariables) => attemptUndo(view.source),
    onSuccess: settle
  });
  const { mutateAsync: readAsync } = useMutation({
    mutationKey: reminderMutationKeys.all,
    mutationFn: ({ id }: ViewVariables) => getReminderCompletion(id)
  });

  const complete = useCallback(
    (view: ReminderView, request: CompleteReminderRequest) =>
      completeAsync({ id: view.id, view, request }),
    [completeAsync]
  );
  const correct = useCallback(
    (
      view: ReminderView,
      request: CompleteReminderRequest,
      recorded: readonly CultivationLogEntry[]
    ) => correctAsync({ id: view.id, view, request, recorded }),
    [correctAsync]
  );
  const undo = useCallback(
    (view: ReminderView) => undoAsync({ id: view.id, view }),
    [undoAsync]
  );
  const read = useCallback(
    (view: ReminderView) => readAsync({ id: view.id, view }),
    [readAsync]
  );

  return { complete, correct, undo, read };
}
