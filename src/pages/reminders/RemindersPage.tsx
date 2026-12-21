import { useCallback, useState } from 'react';

import { t } from '../../i18n/core/t';
import type { I18nKey } from '../../i18n/core/types';
import Button from '../../shared/components/Button/Button';
import { useToastActions } from '../../shared/toast/useToast';
import type { Reminder } from '../../types/Reminder/Reminder';
import AgendaContent from './components/AgendaContent/AgendaContent';
import AgendaFilters from './components/AgendaFilters/AgendaFilters';
import ReminderCard from './components/ReminderCard/ReminderCard';
import type { ReminderActionHandler } from './components/ReminderCard/ReminderCardActions';
import ReminderDeleteDialog from './components/ReminderDeleteDialog/ReminderDeleteDialog';
import ReminderDismissDialog from './components/ReminderDismissDialog/ReminderDismissDialog';
import ReminderFormDialog from './components/ReminderFormDialog/ReminderFormDialog';
import { useAgendaFilters, useBedCheck } from './hooks/useAgendaFilters';
import { useBusyReminderIds } from './hooks/useBusyReminderIds';
import { useLocalToday } from '../../shared/hooks/useLocalToday';
import { useReminderAgenda } from './hooks/useReminderAgenda';
import { useReminderAnomalies } from './hooks/useReminderAnomalies';
import { useReminderDialog } from './hooks/useReminderDialog';
import { useReminderGardenLookup } from './hooks/useReminderGardenLookup';
import { useReminderMutations } from './hooks/useReminderMutations';
import type { AgendaItem } from './utils/agendaGroups';
import { focusReminderCard } from './utils/reminderFocus';
import { toStatusRequest } from './utils/reminderForm';
import { reminderErrorText, resolveReminderCrops } from './utils/reminderTexts';
import type { ReminderAction, ReminderView } from './utils/reminderView';

import './remindersPage.css';

const FALLBACK_FOCUS_ID = 'reminders-page-title';

type StatusTransition = Extract<ReminderAction, 'complete' | 'reopen'>;

const STATUS_TRANSITION_TOASTS = {
  complete: 'reminder.toast.completed',
  reopen: 'reminder.toast.reopened'
} as const satisfies Record<StatusTransition, I18nKey>;

interface ActionTarget {
  readonly view: ReminderView;
  readonly opener: HTMLElement;
}

export default function RemindersPage() {
  const today = useLocalToday();
  const lookup = useReminderGardenLookup();
  const bedCheck = useBedCheck(lookup);
  const agendaFilters = useAgendaFilters(bedCheck);
  const agenda = useReminderAgenda(agendaFilters.query, today);
  const { bedsById, cropsById } = lookup;
  const anomaliesBySlug = useReminderAnomalies(agenda.views);
  const { showSuccessToast, showErrorToast } = useToastActions();
  const { dialog, open, close } = useReminderDialog(FALLBACK_FOCUS_ID);
  const { update, remove } = useReminderMutations();
  const busyIds = useBusyReminderIds();

  const [dismissTarget, setDismissTarget] = useState<ActionTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ActionTarget | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasBeds = !(lookup.status === 'success' && lookup.beds.length === 0);

  const handleSaved = useCallback(
    (reminder: Reminder, kind: 'create' | 'edit') => {
      showSuccessToast(
        t(kind === 'create' ? 'reminder.toast.created' : 'reminder.toast.saved')
      );
      close(reminder.id);
    },
    [showSuccessToast, close]
  );

  const changeStatus = useCallback(
    async (view: ReminderView, transition: StatusTransition) => {
      try {
        await update(view, toStatusRequest(transition));
        showSuccessToast(t(STATUS_TRANSITION_TOASTS[transition]));
      } catch (error) {
        showErrorToast(reminderErrorText(error));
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
        showErrorToast(reminderErrorText(error));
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
      showErrorToast(reminderErrorText(error));
    } finally {
      setDeleteTarget(null);
      document.getElementById(FALLBACK_FOCUS_ID)?.focus();
      setIsSubmitting(false);
    }
  }, [deleteTarget, remove, showSuccessToast, showErrorToast]);

  const handleCloseDelete = useCallback(() => {
    const opener = deleteTarget?.opener;
    setDeleteTarget(null);
    opener?.focus();
  }, [deleteTarget]);

  const handleCreate = useCallback(() => {
    open({ kind: 'create' });
  }, [open]);

  const renderCard = useCallback(
    (item: AgendaItem) => (
      <ReminderCard
        item={item}
        today={today}
        bed={bedsById.get(item.view.bedId)}
        crops={resolveReminderCrops(item.view.plantInstanceIds, cropsById)}
        anomaly={
          item.view.anomalySlug
            ? anomaliesBySlug.get(item.view.anomalySlug)
            : undefined
        }
        isBusy={busyIds.has(item.view.id)}
        onAction={handleAction}
      />
    ),
    [today, bedsById, cropsById, anomaliesBySlug, busyIds, handleAction]
  );

  return (
    <main className="reminders-page">
      <div className="reminders-page__container">
        <header className="reminders-page__header">
          <div className="reminders-page__heading">
            <h1
              id={FALLBACK_FOCUS_ID}
              tabIndex={-1}
              className="reminders-page__title"
            >
              {t('reminder.page.title')}
            </h1>
            <p className="reminders-page__intro">{t('reminder.page.intro')}</p>
          </div>
          {hasBeds && (
            <Button
              variant="primary"
              icon="calendar_today"
              onClick={(event) => open({ kind: 'create' }, event.currentTarget)}
            >
              {t('reminder.page.create')}
            </Button>
          )}
        </header>
        <AgendaFilters
          filters={agendaFilters.filters}
          beds={lookup.beds}
          activeFilterCount={agendaFilters.activeFilterCount}
          onChange={agendaFilters.setFilters}
          onClear={agendaFilters.clearFilters}
        />
        <AgendaContent
          agenda={agenda}
          lookup={lookup}
          today={today}
          hasActiveFilters={agendaFilters.hasActiveFilters}
          onCreate={handleCreate}
          onClearFilters={agendaFilters.clearFilters}
          renderCard={renderCard}
        />
        {dialog && (
          <ReminderFormDialog
            dialog={dialog}
            lookup={lookup}
            today={today}
            onClose={close}
            onSaved={handleSaved}
            onGardenChanged={() => void lookup.invalidateBedCrops()}
          />
        )}
        {dismissTarget && (
          <ReminderDismissDialog
            isOpen
            isSubmitting={isSubmitting}
            onClose={handleCloseDismiss}
            onConfirm={handleConfirmDismiss}
          />
        )}
        {deleteTarget && (
          <ReminderDeleteDialog
            isOpen
            isSubmitting={isSubmitting}
            onClose={handleCloseDelete}
            onConfirm={handleConfirmDelete}
          />
        )}
      </div>
    </main>
  );
}
