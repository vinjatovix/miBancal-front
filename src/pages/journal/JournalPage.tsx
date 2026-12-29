import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';

import { t } from '../../i18n/core/t';
import { useAuth } from '../../shared/auth/useAuth';
import { reminderKeys } from '../../shared/reactQuery/reminderKeys';
import type { ReminderListPage } from '../../types/Reminder/Reminder';
import CultivationLogPanel from '../cultivationLog/CultivationLogPanel';
import { useCultivationLog } from '../cultivationLog/hooks/useCultivationLog';
import AgendaPanel from '../reminders/AgendaPanel';
import { dedupeById } from '../reminders/utils/agendaGroups';
import type { ReminderComparisonItem } from '../reminders/utils/agendaPolling';
import JournalBedFilter from './components/JournalBedFilter/JournalBedFilter';
import JournalGardenFilter from './components/JournalGardenFilter/JournalGardenFilter';
import JournalTabs from './components/JournalTabs/JournalTabs';
import { useIsSplitView } from './hooks/useIsSplitView';
import { useJournalBedList } from './hooks/useJournalBedList';
import { useJournalGardenFilter } from './hooks/useJournalGardenFilter';
import { useJournalSearch } from './hooks/useJournalSearch';
import { useTabScrollMemory } from './hooks/useTabScrollMemory';
import { JOURNAL_TITLE_ID } from './utils/journalFocus';
import { JOURNAL_LAYOUTS, journalRegion } from './utils/journalRegion';
import { JOURNAL_TABS } from './utils/journalSearch';

import './journalPage.css';

export default function JournalPage() {
  const search = useJournalSearch();
  const { tab, bedId, permission, setBed } = search;
  const layout = useIsSplitView();
  const bedList = useJournalBedList();

  const isBedPending = bedId !== undefined && bedList.isPending;
  const log = useCultivationLog(
    isBedPending ? undefined : { ...search.log, bedId, permission }
  );
  const agendaQuery = useMemo(
    () => (isBedPending ? undefined : { ...search.agenda, bedId, permission }),
    [isBedPending, search.agenda, bedId, permission]
  );
  const gardens = useJournalGardenFilter(search, log.garden);
  useTabScrollMemory(tab, layout);

  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const referenceRemindersRef = useRef<readonly ReminderComparisonItem[]>([]);
  const [agendaSync, setAgendaSync] = useState<{
    readonly lastSavedLogId?: string;
    readonly referenceReminders?: readonly ReminderComparisonItem[];
  }>({});

  const handleBeforeLogSave = useCallback(() => {
    const data = queryClient.getQueryData<InfiniteData<ReminderListPage>>(
      reminderKeys.list(userId, agendaQuery ?? {})
    );
    const deduplicated = dedupeById(data?.pages ?? []);
    referenceRemindersRef.current = deduplicated.map((reminder) => ({
      id: reminder.id,
      status: reminder.status,
      scheduledDate: reminder.scheduledDate
    }));
  }, [queryClient, userId, agendaQuery]);

  const handleLogSaved = useCallback((savedLogId: string) => {
    setAgendaSync({
      lastSavedLogId: savedLogId,
      referenceReminders: referenceRemindersRef.current
    });
  }, []);

  const { cropsById } = log.garden;
  const changeBed = useCallback(
    (next: string | undefined) =>
      setBed(next, (cropId) => cropsById.get(cropId)?.bedId),
    [setBed, cropsById]
  );

  return (
    <div className={`journal journal--${layout}`}>
      <div className="journal__header">
        <h1 id={JOURNAL_TITLE_ID} tabIndex={-1} className="journal__title">
          {t('journal.page.title')}
        </h1>
        <div className="journal__filters">
          {gardens.isOffered && (
            <JournalGardenFilter
              permission={permission}
              onChange={gardens.choose}
            />
          )}
          <JournalBedFilter
            garden={log.garden}
            bedId={bedId}
            beds={gardens.beds}
            onChange={changeBed}
          />
        </div>
      </div>
      {layout === JOURNAL_LAYOUTS.tabs && (
        <JournalTabs selected={tab} onChange={search.setTab} />
      )}
      <div className="journal__panels">
        <div className="journal__column">
          <CultivationLogPanel
            log={log}
            filters={search.log}
            bedId={bedId}
            offeredBedIds={gardens.bedIds}
            activeFilterCount={search.logActiveFilterCount}
            isGardenFiltered={permission !== undefined}
            onFiltersChange={search.setLogFilters}
            onClearFilters={search.clearLogFilters}
            onSeeAllGardens={gardens.seeAll}
            onBeforeLogSave={handleBeforeLogSave}
            onLogSaved={handleLogSaved}
            region={journalRegion(JOURNAL_TABS.log, tab, layout)}
          />
        </div>
        <div className="journal__column">
          <AgendaPanel
            query={agendaQuery}
            bedId={bedId}
            filters={search.agenda}
            activeFilterCount={search.agendaActiveFilterCount}
            isGardenFiltered={permission !== undefined}
            onFiltersChange={search.setAgendaFilters}
            onClearFilters={search.clearAgendaFilters}
            onSeeAllGardens={gardens.seeAll}
            lastSavedLogId={agendaSync.lastSavedLogId}
            referenceReminders={agendaSync.referenceReminders}
            region={journalRegion(JOURNAL_TABS.agenda, tab, layout)}
          />
        </div>
      </div>
    </div>
  );
}
