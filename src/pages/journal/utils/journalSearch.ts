import { isCalendarDate } from '../../../shared/utils/calendarDay';
import { isUuid } from '../../../shared/utils/isUuid';
import type { LogPanelFilters } from '../../cultivationLog/utils/cultivationLogFilters';
import {
  isLocationPermission,
  type LocationPermission
} from '../../../types/Location/Location';
import { isLogType } from '../../../types/CultivationLog/cultivationLogValues';
import { isReminderType } from '../../../types/Reminder/reminderValues';
import {
  DEFAULT_AGENDA_STATUS,
  isAgendaStatus,
  validateDateRange,
  type AgendaPanelFilters
} from '../../reminders/utils/agendaFilters';

export const JOURNAL_TABS = {
  log: 'log',
  agenda: 'agenda'
} as const;

export type JournalTab = (typeof JOURNAL_TABS)[keyof typeof JOURNAL_TABS];

export const DEFAULT_JOURNAL_TAB: JournalTab = JOURNAL_TABS.log;

export interface JournalSearch {
  readonly tab?: JournalTab;
  readonly bedId?: string;
  readonly permission?: LocationPermission;
  readonly log: LogPanelFilters;
  readonly agenda: AgendaPanelFilters;
}

export interface ReadJournalSearch {
  readonly search: JournalSearch;
  readonly isClean: boolean;
}

export const JOURNAL_KEYS = {
  tab: 'tab',
  bed: 'bed',
  permission: 'permission',
  logType: 'logType',
  logCrop: 'logCrop',
  agendaStatus: 'agendaStatus',
  agendaType: 'agendaType',
  agendaFrom: 'agendaFrom',
  agendaTo: 'agendaTo'
} as const;

type JournalKey = (typeof JOURNAL_KEYS)[keyof typeof JOURNAL_KEYS];

const KEY_ORDER: readonly JournalKey[] = Object.values(JOURNAL_KEYS);

const KNOWN_KEYS: ReadonlySet<string> = new Set(KEY_ORDER);

function isJournalTab(value: string): value is JournalTab {
  return value === JOURNAL_TABS.log || value === JOURNAL_TABS.agenda;
}

function isUuidValue(value: string): value is string {
  return isUuid(value);
}

function isCalendarDay(value: string): value is string {
  return isCalendarDate(value);
}

interface Reader {
  readonly params: URLSearchParams;
  dropped: boolean;
}

function readValue<T extends string>(
  reader: Reader,
  key: JournalKey,
  isValid: (value: string) => value is T
): T | undefined {
  const raw = reader.params.get(key);
  if (raw === null) return undefined;
  if (isValid(raw)) return raw;
  reader.dropped = true;
  return undefined;
}

function readAgenda(reader: Reader): AgendaPanelFilters {
  const from = readValue(reader, JOURNAL_KEYS.agendaFrom, isCalendarDay);
  const to = readValue(reader, JOURNAL_KEYS.agendaTo, isCalendarDay);
  const isRangeValid = validateDateRange(from, to).ok;
  if (!isRangeValid) reader.dropped = true;
  return {
    status:
      readValue(reader, JOURNAL_KEYS.agendaStatus, isAgendaStatus) ??
      DEFAULT_AGENDA_STATUS,
    type: readValue(reader, JOURNAL_KEYS.agendaType, isReminderType),
    from: isRangeValid ? from : undefined,
    to: isRangeValid ? to : undefined
  };
}

function hasOnlyKnownSingleKeys(params: URLSearchParams): boolean {
  const keys = [...params.keys()];
  return (
    keys.every((key) => KNOWN_KEYS.has(key)) &&
    new Set(keys).size === keys.length
  );
}

export function readJournalSearch(params: URLSearchParams): ReadJournalSearch {
  const reader: Reader = { params, dropped: false };
  const search: JournalSearch = {
    tab: readValue(reader, JOURNAL_KEYS.tab, isJournalTab),
    bedId: readValue(reader, JOURNAL_KEYS.bed, isUuidValue),
    permission: readValue(
      reader,
      JOURNAL_KEYS.permission,
      isLocationPermission
    ),
    log: {
      type: readValue(reader, JOURNAL_KEYS.logType, isLogType),
      plantInstanceId: readValue(reader, JOURNAL_KEYS.logCrop, isUuidValue)
    },
    agenda: readAgenda(reader)
  };
  return {
    search,
    isClean: !reader.dropped && hasOnlyKnownSingleKeys(params)
  };
}

function nonDefaultStatus(agenda: AgendaPanelFilters): string | undefined {
  return agenda.status === DEFAULT_AGENDA_STATUS ? undefined : agenda.status;
}

export function writeJournalSearch(search: JournalSearch): URLSearchParams {
  const values: Record<JournalKey, string | undefined> = {
    tab: search.tab,
    bed: search.bedId,
    permission: search.permission,
    logType: search.log.type,
    logCrop: search.log.plantInstanceId,
    agendaStatus: nonDefaultStatus(search.agenda),
    agendaType: search.agenda.type,
    agendaFrom: search.agenda.from,
    agendaTo: search.agenda.to
  };
  const params = new URLSearchParams();
  for (const key of KEY_ORDER) {
    const value = values[key];
    if (value !== undefined) params.set(key, value);
  }
  return params;
}
