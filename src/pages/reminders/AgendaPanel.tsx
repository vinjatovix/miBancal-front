import { useCallback } from 'react';

import { t } from '../../i18n/core/t';
import Button from '../../shared/components/Button/Button';
import { useLocalToday } from '../../shared/hooks/useLocalToday';
import { useToastActions } from '../../shared/toast/useToast';
import type { Reminder } from '../../types/Reminder/Reminder';
import type { JournalRegionProps } from '../journal/utils/journalRegion';
import AgendaContent from './components/AgendaContent/AgendaContent';
import AgendaFilters from './components/AgendaFilters/AgendaFilters';
import ReminderCard from './components/ReminderCard/ReminderCard';
import ReminderDeleteDialog from './components/ReminderDeleteDialog/ReminderDeleteDialog';
import ReminderDismissDialog from './components/ReminderDismissDialog/ReminderDismissDialog';
import ReminderFormDialog from './components/ReminderFormDialog/ReminderFormDialog';
import { useBusyReminderIds } from './hooks/useBusyReminderIds';
import { useReminderActions } from './hooks/useReminderActions';
import { useReminderAgenda } from './hooks/useReminderAgenda';
import { useReminderAnomalies } from './hooks/useReminderAnomalies';
import { useReminderDialog } from './hooks/useReminderDialog';
import { useReminderGardenLookup } from './hooks/useReminderGardenLookup';
import type {
  AgendaFilters as AgendaQuery,
  AgendaPanelFilters
} from './utils/agendaFilters';
import type { AgendaItem } from './utils/agendaGroups';
import { AGENDA_TITLE_ID } from './utils/reminderFocus';
import { resolveReminderCrops } from './utils/reminderTexts';

import './agendaPanel.css';

export interface AgendaPanelProps {
  readonly query: AgendaQuery | undefined;
  readonly bedId?: string;
  readonly filters: AgendaPanelFilters;
  readonly activeFilterCount: number;
  readonly isGardenFiltered?: boolean;
  readonly onFiltersChange: (filters: AgendaPanelFilters) => void;
  readonly onClearFilters: () => void;
  readonly onSeeAllGardens?: () => void;
  readonly region: JournalRegionProps;
}

export default function AgendaPanel({
  query,
  bedId,
  filters,
  activeFilterCount,
  isGardenFiltered,
  onFiltersChange,
  onClearFilters,
  onSeeAllGardens,
  region
}: AgendaPanelProps) {
  const today = useLocalToday();
  const lookup = useReminderGardenLookup();
  const agenda = useReminderAgenda(query, today, lookup.locationsById);
  const { bedsById, cropsById, areSharedNamesLoading } = lookup;
  const anomaliesBySlug = useReminderAnomalies(agenda.views);
  const { showSuccessToast } = useToastActions();
  const { dialog, open, close } = useReminderDialog(AGENDA_TITLE_ID);
  const actions = useReminderActions(open);
  const { handleAction, dismissTarget, deleteTarget, isSubmitting } = actions;
  const busyIds = useBusyReminderIds();

  const hasBeds = !lookup.hasNoBeds;

  const handleSaved = useCallback(
    (reminder: Reminder, kind: 'create' | 'edit') => {
      showSuccessToast(
        t(kind === 'create' ? 'reminder.toast.created' : 'reminder.toast.saved')
      );
      close(reminder.id);
    },
    [showSuccessToast, close]
  );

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
        areSharedNamesLoading={areSharedNamesLoading}
        onAction={handleAction}
      />
    ),
    [
      today,
      bedsById,
      cropsById,
      anomaliesBySlug,
      busyIds,
      areSharedNamesLoading,
      handleAction
    ]
  );

  return (
    <>
      <section className="reminders-page" {...region}>
        <div className="reminders-page__container">
          <div className="reminders-page__header">
            <div className="reminders-page__heading">
              <h2
                id={AGENDA_TITLE_ID}
                tabIndex={-1}
                className="reminders-page__title"
              >
                {t('reminder.page.title')}
              </h2>
              <p className="reminders-page__intro">
                {t('reminder.page.intro')}
              </p>
            </div>
            {hasBeds && (
              <Button
                variant="primary"
                icon="calendar_today"
                onClick={(event) =>
                  open({ kind: 'create' }, event.currentTarget)
                }
              >
                {t('reminder.page.create')}
              </Button>
            )}
          </div>
          <AgendaFilters
            filters={filters}
            activeFilterCount={activeFilterCount}
            onChange={onFiltersChange}
            onClear={onClearFilters}
          />
          <AgendaContent
            agenda={agenda}
            lookup={lookup}
            today={today}
            hasActiveFilters={activeFilterCount > 0}
            isBedSelected={bedId !== undefined}
            isGardenFiltered={isGardenFiltered}
            onCreate={handleCreate}
            onClearFilters={onClearFilters}
            onSeeAllGardens={onSeeAllGardens}
            renderCard={renderCard}
          />
        </div>
      </section>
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
          onClose={actions.closeDismiss}
          onConfirm={actions.confirmDismiss}
        />
      )}
      {deleteTarget && (
        <ReminderDeleteDialog
          isOpen
          isSubmitting={isSubmitting}
          onClose={actions.closeDelete}
          onConfirm={actions.confirmDelete}
        />
      )}
    </>
  );
}
