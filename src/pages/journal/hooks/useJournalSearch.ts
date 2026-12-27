import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams, type NavigateOptions } from 'react-router-dom';

import {
  changeBedFilter,
  countLogFilters,
  type LogPanelFilters
} from '../../cultivationLog/utils/cultivationLogFilters';
import {
  countActiveFilters,
  DEFAULT_AGENDA_STATUS,
  type AgendaPanelFilters
} from '../../reminders/utils/agendaFilters';
import {
  DEFAULT_JOURNAL_TAB,
  readJournalSearch,
  writeJournalSearch,
  type JournalSearch,
  type JournalTab
} from '../utils/journalSearch';

export type BedOfCrop = (plantInstanceId: string) => string | undefined;

export interface UseJournalSearchReturn {
  readonly tab: JournalTab;
  readonly bedId?: string;
  readonly log: LogPanelFilters;
  readonly agenda: AgendaPanelFilters;
  readonly logActiveFilterCount: number;
  readonly agendaActiveFilterCount: number;
  readonly setTab: (tab: JournalTab) => void;
  readonly setBed: (bedId: string | undefined, bedOfCrop: BedOfCrop) => void;
  readonly setLogFilters: (filters: LogPanelFilters) => void;
  readonly clearLogFilters: () => void;
  readonly setAgendaFilters: (filters: AgendaPanelFilters) => void;
  readonly clearAgendaFilters: () => void;
}

type SearchChange = (search: JournalSearch) => JournalSearch;

const TAB_OPTIONS: NavigateOptions = {
  replace: true,
  preventScrollReset: true
};

function withBed(
  search: JournalSearch,
  bedId: string | undefined,
  bedOfCrop: BedOfCrop
): JournalSearch {
  const next = changeBedFilter(
    { ...search.log, bedId: search.bedId },
    bedId,
    bedOfCrop
  );
  return {
    ...search,
    bedId: next.bedId,
    log: { type: next.type, plantInstanceId: next.plantInstanceId }
  };
}

export function useJournalSearch(): UseJournalSearchReturn {
  const [searchParams, setSearchParams] = useSearchParams();
  const { search, isClean } = useMemo(
    () => readJournalSearch(searchParams),
    [searchParams]
  );

  useEffect(() => {
    if (isClean) return;
    setSearchParams(writeJournalSearch(search), { replace: true });
  }, [isClean, search, setSearchParams]);

  const change = useCallback(
    (update: SearchChange, options?: NavigateOptions) =>
      setSearchParams(
        (current) =>
          writeJournalSearch(update(readJournalSearch(current).search)),
        options
      ),
    [setSearchParams]
  );

  const setTab = useCallback(
    (tab: JournalTab) =>
      change((current) => ({ ...current, tab }), TAB_OPTIONS),
    [change]
  );
  const setBed = useCallback(
    (bedId: string | undefined, bedOfCrop: BedOfCrop) =>
      change((current) => withBed(current, bedId, bedOfCrop)),
    [change]
  );
  const setLogFilters = useCallback(
    (log: LogPanelFilters) => change((current) => ({ ...current, log })),
    [change]
  );
  const clearLogFilters = useCallback(
    () => change((current) => ({ ...current, log: {} })),
    [change]
  );
  const setAgendaFilters = useCallback(
    (agenda: AgendaPanelFilters) =>
      change((current) => ({ ...current, agenda })),
    [change]
  );
  const clearAgendaFilters = useCallback(
    () =>
      change((current) => ({
        ...current,
        agenda: { status: DEFAULT_AGENDA_STATUS }
      })),
    [change]
  );

  return {
    tab: search.tab ?? DEFAULT_JOURNAL_TAB,
    bedId: search.bedId,
    log: search.log,
    agenda: search.agenda,
    logActiveFilterCount: countLogFilters(search.log),
    agendaActiveFilterCount: countActiveFilters(search.agenda),
    setTab,
    setBed,
    setLogFilters,
    clearLogFilters,
    setAgendaFilters,
    clearAgendaFilters
  };
}
