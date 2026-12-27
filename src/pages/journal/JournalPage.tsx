import { useCallback } from 'react';

import { t } from '../../i18n/core/t';
import CultivationLogPanel from '../cultivationLog/CultivationLogPanel';
import { useCultivationLog } from '../cultivationLog/hooks/useCultivationLog';
import AgendaPanel from '../reminders/AgendaPanel';
import JournalBedFilter from './components/JournalBedFilter/JournalBedFilter';
import JournalTabs from './components/JournalTabs/JournalTabs';
import { useIsSplitView } from './hooks/useIsSplitView';
import { useJournalBedList } from './hooks/useJournalBedList';
import { useJournalSearch } from './hooks/useJournalSearch';
import { useTabScrollMemory } from './hooks/useTabScrollMemory';
import { journalRegion } from './utils/journalRegion';

import './journalPage.css';

export default function JournalPage() {
  const search = useJournalSearch();
  const { tab, bedId, setBed } = search;
  const layout = useIsSplitView();
  const bedList = useJournalBedList();
  const isBedPending = bedId !== undefined && bedList.isPending;
  const log = useCultivationLog(
    isBedPending ? undefined : { ...search.log, bedId }
  );
  const agendaQuery = isBedPending ? undefined : { ...search.agenda, bedId };
  useTabScrollMemory(tab, layout);

  const { cropsById } = log.garden;
  const changeBed = useCallback(
    (next: string | undefined) =>
      setBed(next, (cropId) => cropsById.get(cropId)?.bedId),
    [setBed, cropsById]
  );

  return (
    <div className={`journal journal--${layout}`}>
      <div className="journal__header">
        <h1 className="journal__title">{t('journal.page.title')}</h1>
        <JournalBedFilter
          garden={log.garden}
          bedId={bedId}
          onChange={changeBed}
        />
      </div>
      {layout === 'tabs' && (
        <JournalTabs selected={tab} onChange={search.setTab} />
      )}
      <div className="journal__panels">
        <div className="journal__column">
          <CultivationLogPanel
            log={log}
            filters={search.log}
            bedId={bedId}
            activeFilterCount={search.logActiveFilterCount}
            onFiltersChange={search.setLogFilters}
            onClearFilters={search.clearLogFilters}
            region={journalRegion('log', tab, layout)}
          />
        </div>
        <div className="journal__column">
          <AgendaPanel
            query={agendaQuery}
            bedId={bedId}
            filters={search.agenda}
            activeFilterCount={search.agendaActiveFilterCount}
            onFiltersChange={search.setAgendaFilters}
            onClearFilters={search.clearAgendaFilters}
            region={journalRegion('agenda', tab, layout)}
          />
        </div>
      </div>
    </div>
  );
}
