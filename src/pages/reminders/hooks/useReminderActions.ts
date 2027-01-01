import { useCallback, useState } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { useToastActions } from '../../../shared/toast/useToast';
import type { ReminderActionHandler } from '../components/ReminderCard/ReminderCardActions';
import { AGENDA_TITLE_ID, focusReminderCard } from '../utils/reminderFocus';
import { toStatusRequest } from '../utils/reminderForm';
import { reminderErrorText } from '../utils/reminderTexts';
import type { ReminderAction, ReminderView } from '../utils/reminderView';
import { REMINDER_WRITES } from '../utils/reminderWriteErrors';
import type { ReminderDialogControls } from './useReminderDialog';
import { useReminderMutations } from './useReminderMutations';

type StatusTransition = Extract<ReminderAction, 'complete' | 'reopen'>;

const STATUS_TRANSITION_TOASTS = {
  complete: 'reminder.toast.completed',
  reopen: 'reminder.toast.reopened'
} as const satisfies Record<StatusTransition, I18nKey>;

export interface ActionTarget {
  readonly view: ReminderView;
  readonly opener: HTMLElement;
}

export interface ReminderActions {
  readonly handleAction: ReminderActionHandler;
  readonly dismissTarget: ActionTarget | null;
  readonly deleteTarget: ActionTarget | null;
  readonly isSubmitting: boolean;
  readonly confirmDismiss: (reason: string | undefined) => Promise<void>;
  readonly closeDismiss: () => void;
  readonly confirmDelete: () => Promise<void>;
  readonly closeDelete: () => void;
}

export function useReminderActions(
  open: ReminderDialogControls['open']
): ReminderActions {
  const { showSuccessToast, showErrorToast } = useToastActions();
  const { update, remove } = useReminderMutations();
  const [dismissTarget, setDismissTarget] = useState<ActionTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ActionTarget | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const changeStatus = useCallback(
    async (view: ReminderView, transition: StatusTransition) => {
      try {
        await update(view, toStatusRequest(transition));
        showSuccessToast(t(STATUS_TRANSITION_TOASTS[transition]));
      } catch (error) {
        showErrorToast(reminderErrorText(error, REMINDER_WRITES.update));
      }
    },
    [update, showSuccessToast, showErrorToast]
  );

  const handleAction: ReminderActionHandler = useCallback(
    (action: ReminderAction, view: ReminderView, opener: HTMLElement) => {
      if (action === 'edit') {
        open({ kind: 'edit', view }, opener);
        return;
      }
      if (action === 'complete' || action === 'reopen') {
        void changeStatus(view, action);
        return;
      }
      if (action === 'dismiss') {
        setDismissTarget({ view, opener });
        return;
      }
      if (action === 'delete') {
        setDeleteTarget({ view, opener });
      }
    },
    [open, changeStatus]
  );

  const handleConfirmDismiss = useCallback(
    async (reason: string | undefined) => {
      if (!dismissTarget) return;
      const { view, opener } = dismissTarget;
      setIsSubmitting(true);
      try {
        await update(view, toStatusRequest('dismiss', reason));
        showSuccessToast(t('reminder.toast.dismissed'));
        setDismissTarget(null);
        if (opener.isConnected) opener.focus();
        else focusReminderCard(view.id);
      } catch (error) {
        showErrorToast(reminderErrorText(error, REMINDER_WRITES.update));
      } finally {
        setIsSubmitting(false);
      }
    },
    [dismissTarget, update, showSuccessToast, showErrorToast]
  );

  const handleCloseDismiss = useCallback(() => {
    const opener = dismissTarget?.opener;
    setDismissTarget(null);
    opener?.focus();
  }, [dismissTarget]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const { view } = deleteTarget;
    setIsSubmitting(true);
    try {
      await remove(view);
      showSuccessToast(t('reminder.toast.deleted'));
    } catch (error) {
      showErrorToast(reminderErrorText(error, REMINDER_WRITES.delete));
    } finally {
      setDeleteTarget(null);
      document.getElementById(AGENDA_TITLE_ID)?.focus();
      setIsSubmitting(false);
    }
  }, [deleteTarget, remove, showSuccessToast, showErrorToast]);

  const handleCloseDelete = useCallback(() => {
    const opener = deleteTarget?.opener;
    setDeleteTarget(null);
    opener?.focus();
  }, [deleteTarget]);

  return {
    handleAction,
    dismissTarget,
    deleteTarget,
    isSubmitting,
    confirmDismiss: handleConfirmDismiss,
    closeDismiss: handleCloseDismiss,
    confirmDelete: handleConfirmDelete,
    closeDelete: handleCloseDelete
  };
}
