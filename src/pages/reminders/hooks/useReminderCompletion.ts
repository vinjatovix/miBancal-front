import { useCallback, useRef, useState } from 'react';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/reminderCompletion';
import { useAuth } from '../../../shared/auth/useAuth';
import { useLocalToday } from '../../../shared/hooks/useLocalToday';
import { ACTION_TOAST_DURATION } from '../../../shared/toast/toastStore';
import { useToastActions } from '../../../shared/toast/useToast';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import {
  REMINDER_STATUSES,
  type Reminder
} from '../../../types/Reminder/Reminder';
import {
  COMPLETION_UNDO,
  type CompletedWork,
  type CompleteReminderRequest,
  type ReminderCompletion
} from '../../../types/Reminder/ReminderCompletion';
import { ATTEMPT_RESULTS } from '../utils/completionAttempts';
import {
  refusedCompletionErrors,
  type CompletionFormErrors
} from '../utils/completionForm';
import {
  correctedText,
  failedCompletionText,
  failedCorrectionText,
  failedUndoText,
  foundClosedText,
  recordedText
} from '../utils/completionTexts';
import {
  COMPLETION_WAYS,
  completionWayOf,
  isOneTap,
  recordsWork
} from '../utils/completionWays';
import { AGENDA_TITLE_ID, focusReminderCard } from '../utils/reminderFocus';
import { toStatusRequest } from '../utils/reminderForm';
import { reminderErrorText } from '../utils/reminderTexts';
import { toReminderView, type ReminderView } from '../utils/reminderView';
import { REMINDER_WRITES } from '../utils/reminderWriteErrors';
import { useCompletionMutations } from './useCompletionMutations';
import { useReminderMutations } from './useReminderMutations';

interface DialogTarget {
  readonly view: ReminderView;
  readonly opener?: HTMLElement;
}

export interface CompletionFormTarget extends DialogTarget {
  readonly type: CompletedWork['type'];
  readonly recorded?: readonly CultivationLogEntry[];
  readonly refused?: CompletionFormErrors;
  readonly failure?: string;
}

type SendResult =
  | { readonly isSettled: true }
  | {
      readonly isSettled: false;
      readonly failure: string;
      readonly refused?: CompletionFormErrors;
      readonly current?: Reminder;
      readonly recorded?: readonly CultivationLogEntry[];
    };

const SETTLED: SendResult = { isSettled: true };

export interface ReminderCompletionControls {
  readonly formTarget: CompletionFormTarget | null;
  readonly planTarget: DialogTarget | null;
  readonly undoTarget: DialogTarget | null;
  readonly isSending: boolean;
  readonly complete: (view: ReminderView, opener: HTMLElement) => void;
  readonly submitForm: (request: CompleteReminderRequest) => Promise<void>;
  readonly closeWithoutRecord: (view: ReminderView) => Promise<void>;
  readonly confirmDoneOnPlan: () => Promise<void>;
  readonly correct: (view: ReminderView, opener?: HTMLElement) => Promise<void>;
  readonly reopen: (view: ReminderView, opener: HTMLElement) => Promise<void>;
  readonly confirmUndo: () => Promise<void>;
  readonly closeDialog: () => void;
}

function isCompletedBy(
  { status, metadata }: Reminder,
  username: string | undefined
): boolean {
  return (
    status === REMINDER_STATUSES.completed && metadata.updatedBy === username
  );
}

function losesWrittenData({ entries }: ReminderCompletion): boolean {
  return entries.some(
    (entry) =>
      entry.notes !== undefined ||
      ('details' in entry && Object.keys(entry.details ?? {}).length > 0)
  );
}

function focusAfter({ view, opener }: DialogTarget): void {
  requestAnimationFrame(() => {
    if (opener?.isConnected) opener.focus();
    else if (!focusReminderCard(view.id)) {
      document.getElementById(AGENDA_TITLE_ID)?.focus();
    }
  });
}

export function useReminderCompletion(): ReminderCompletionControls {
  const today = useLocalToday();
  const { user } = useAuth();
  const username = user?.username;
  const { showToast, showSuccessToast, showErrorToast } = useToastActions();
  const { update } = useReminderMutations();
  const mutations = useCompletionMutations();
  const [formTarget, setFormTarget] = useState<CompletionFormTarget | null>(
    null
  );
  const [planTarget, setPlanTarget] = useState<DialogTarget | null>(null);
  const [undoTarget, setUndoTarget] = useState<DialogTarget | null>(null);
  const [isSending, setIsSending] = useState(false);
  const isSendingRef = useRef(false);

  const closeDialog = useCallback(() => {
    const target = formTarget ?? planTarget ?? undoTarget;
    setFormTarget(null);
    setPlanTarget(null);
    setUndoTarget(null);
    if (target) focusAfter(target);
  }, [formTarget, planTarget, undoTarget]);

  const changeStatus = useCallback(
    async (
      view: ReminderView,
      transition: 'complete' | 'reopen',
      doneText: string
    ) => {
      try {
        await update(view, toStatusRequest(transition));
        showSuccessToast(doneText);
      } catch (error) {
        showErrorToast(reminderErrorText(error, REMINDER_WRITES.update));
      }
    },
    [update, showSuccessToast, showErrorToast]
  );

  const undo = useCallback(
    async (view: ReminderView) => {
      const attempt = await mutations.undo(view);
      switch (attempt.kind) {
        case ATTEMPT_RESULTS.saved:
        case ATTEMPT_RESULTS.foundDone:
          showSuccessToast(t('reminderCompletion.toast.undone'));
          return;
        case ATTEMPT_RESULTS.missing:
          showErrorToast(t('reminder.errors.notFound'));
          return;
        case ATTEMPT_RESULTS.failed:
          showErrorToast(failedUndoText(attempt));
      }
    },
    [mutations, showSuccessToast, showErrorToast]
  );

  const reopen = useCallback(
    async (view: ReminderView, opener: HTMLElement) => {
      const reopened = t('reminder.toast.reopened');
      if (view.status === REMINDER_STATUSES.dismissed) {
        await changeStatus(view, 'reopen', reopened);
        return;
      }
      let completion: ReminderCompletion;
      try {
        completion = await mutations.read(view);
      } catch (error) {
        showErrorToast(reminderErrorText(error, REMINDER_WRITES.update));
        return;
      }
      if (completion.undo === COMPLETION_UNDO.forbidden) {
        showErrorToast(t('reminderCompletion.errors.undoForbidden'));
        return;
      }
      if (completion.undo === COMPLETION_UNDO.notRecorded) {
        await changeStatus(view, 'reopen', reopened);
        return;
      }
      if (losesWrittenData(completion)) setUndoTarget({ view, opener });
      else await undo(view);
    },
    [changeStatus, mutations, undo, showErrorToast]
  );

  const correct = useCallback(
    async (view: ReminderView, opener?: HTMLElement) => {
      const { type } = view;
      if (!recordsWork(type)) return;
      let completion: ReminderCompletion;
      try {
        completion = await mutations.read(view);
      } catch (error) {
        showErrorToast(reminderErrorText(error, REMINDER_WRITES.update));
        return;
      }
      switch (completion.undo) {
        case COMPLETION_UNDO.undoable:
          setFormTarget({ view, opener, type, recorded: completion.entries });
          return;
        case COMPLETION_UNDO.forbidden:
          showErrorToast(t('reminderCompletion.errors.correctForbidden'));
          return;
        case COMPLETION_UNDO.notRecorded:
          showToast({
            message: t('reminderCompletion.toast.nothingToCorrect'),
            variant: 'info'
          });
      }
    },
    [mutations, showToast, showErrorToast]
  );

  const announceRecorded = useCallback(
    (reminder: Reminder, nextReminders: readonly Reminder[]) => {
      const completed = toReminderView(reminder);
      showToast({
        message: recordedText(nextReminders, today),
        variant: 'success',
        duration: ACTION_TOAST_DURATION,
        actions: [
          ...(isOneTap(completed.type)
            ? [
                {
                  label: t('reminderCompletion.addDetails'),
                  onSelect: () => void correct(completed)
                }
              ]
            : []),
          {
            label: t('reminderCompletion.undo'),
            onSelect: () => void undo(completed)
          }
        ]
      });
    },
    [showToast, today, undo, correct]
  );

  const send = useCallback(
    async (
      view: ReminderView,
      request: CompleteReminderRequest
    ): Promise<SendResult> => {
      const attempt = await mutations.complete(view, request);
      switch (attempt.kind) {
        case ATTEMPT_RESULTS.saved:
          announceRecorded(attempt.reminder, attempt.nextReminders);
          return SETTLED;
        case ATTEMPT_RESULTS.foundDone:
          if (
            attempt.wasAnswerLost &&
            isCompletedBy(attempt.reminder, username)
          ) {
            announceRecorded(attempt.reminder, []);
            return SETTLED;
          }
          showToast({
            message: foundClosedText(attempt.reminder, username),
            variant: 'info',
            duration: ACTION_TOAST_DURATION
          });
          return SETTLED;
        case ATTEMPT_RESULTS.missing:
          showErrorToast(t('reminder.errors.notFound'));
          return SETTLED;
        case ATTEMPT_RESULTS.failed:
          return {
            isSettled: false,
            failure: failedCompletionText(attempt),
            refused: refusedCompletionErrors(attempt.error, request),
            current: attempt.current
          };
      }
    },
    [mutations, announceRecorded, showToast, showErrorToast, username]
  );

  const sendCorrection = useCallback(
    async (
      view: ReminderView,
      request: CompleteReminderRequest,
      recorded: readonly CultivationLogEntry[]
    ): Promise<SendResult> => {
      const attempt = await mutations.correct(view, request, recorded);
      switch (attempt.kind) {
        case ATTEMPT_RESULTS.saved:
          showSuccessToast(correctedText(attempt.nextReminders, today));
          return SETTLED;
        case ATTEMPT_RESULTS.replaced:
          if (
            attempt.wasAnswerLost &&
            attempt.entries.length > 0 &&
            attempt.entries.every(({ recordedBy }) => recordedBy === username)
          ) {
            showSuccessToast(correctedText([], today));
            return SETTLED;
          }
          return {
            isSettled: false,
            failure: t('reminderCompletion.errors.replacedMeanwhile'),
            current: attempt.reminder,
            recorded: attempt.entries
          };
        case ATTEMPT_RESULTS.notCorrectable:
          showErrorToast(t('reminderCompletion.errors.noLongerCorrectable'));
          return SETTLED;
        case ATTEMPT_RESULTS.missing:
          showErrorToast(t('reminder.errors.notFound'));
          return SETTLED;
        case ATTEMPT_RESULTS.failed:
          return {
            isSettled: false,
            failure: failedCorrectionText(attempt),
            refused: refusedCompletionErrors(attempt.error, request),
            current: attempt.current
          };
      }
    },
    [mutations, showSuccessToast, showErrorToast, today, username]
  );

  const complete = useCallback(
    (view: ReminderView, opener: HTMLElement) => {
      const { type } = view;
      if (isOneTap(type)) {
        void send(view, { type, date: today }).then((result) => {
          if (result.isSettled) return;
          if (result.refused) {
            setFormTarget({ view, opener, type, refused: result.refused });
          } else showErrorToast(result.failure);
        });
        return;
      }
      if (recordsWork(type)) {
        setFormTarget({ view, opener, type });
        return;
      }
      if (completionWayOf(type) === COMPLETION_WAYS.onPlan) {
        setPlanTarget({ view, opener });
        return;
      }
      void changeStatus(view, 'complete', t('reminder.toast.completed'));
    },
    [send, changeStatus, showErrorToast, today]
  );

  const whileSending = useCallback(async (work: () => Promise<void>) => {
    if (isSendingRef.current) return;
    isSendingRef.current = true;
    setIsSending(true);
    try {
      await work();
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }
  }, []);

  const submitForm = useCallback(
    (request: CompleteReminderRequest) =>
      whileSending(async () => {
        if (!formTarget) return;
        const result = formTarget.recorded
          ? await sendCorrection(formTarget.view, request, formTarget.recorded)
          : await send(formTarget.view, request);
        if (result.isSettled) {
          closeDialog();
          return;
        }
        const { refused, failure, current } = result;
        const recorded = result.recorded ?? formTarget.recorded;
        if (current && current.type !== formTarget.type) {
          showErrorToast(failure);
          closeDialog();
          return;
        }
        setFormTarget({
          ...formTarget,
          recorded,
          refused,
          failure: refused ? undefined : failure,
          view: current ? toReminderView(current) : formTarget.view
        });
      }),
    [
      whileSending,
      formTarget,
      send,
      sendCorrection,
      showErrorToast,
      closeDialog
    ]
  );

  const closeWithoutRecord = useCallback(
    (view: ReminderView) =>
      changeStatus(view, 'complete', t('reminderCompletion.toast.closed')),
    [changeStatus]
  );

  const confirmDoneOnPlan = useCallback(
    () =>
      whileSending(async () => {
        if (!planTarget) return;
        await closeWithoutRecord(planTarget.view);
        closeDialog();
      }),
    [whileSending, planTarget, closeWithoutRecord, closeDialog]
  );

  const confirmUndo = useCallback(
    () =>
      whileSending(async () => {
        if (!undoTarget) return;
        await undo(undoTarget.view);
        closeDialog();
      }),
    [whileSending, undoTarget, undo, closeDialog]
  );

  return {
    formTarget,
    planTarget,
    undoTarget,
    isSending,
    complete,
    submitForm,
    closeWithoutRecord,
    confirmDoneOnPlan,
    correct,
    reopen,
    confirmUndo,
    closeDialog
  };
}
