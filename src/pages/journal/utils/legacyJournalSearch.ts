import { JOURNAL_KEYS } from './journalSearch';

export type LegacyJournalPage = 'reminders' | 'cultivationLog';

type LegacyKeys = readonly (readonly [string, string])[];

const LEGACY_KEYS: Record<LegacyJournalPage, LegacyKeys> = {
  reminders: [
    ['bed', JOURNAL_KEYS.bed],
    ['status', JOURNAL_KEYS.agendaStatus],
    ['type', JOURNAL_KEYS.agendaType],
    ['from', JOURNAL_KEYS.agendaFrom],
    ['to', JOURNAL_KEYS.agendaTo]
  ],
  cultivationLog: [
    ['bed', JOURNAL_KEYS.bed],
    ['type', JOURNAL_KEYS.logType],
    ['crop', JOURNAL_KEYS.logCrop]
  ]
};

export function legacyJournalSearch(
  from: LegacyJournalPage,
  params: URLSearchParams
): URLSearchParams {
  const search = new URLSearchParams();
  if (from === 'reminders') search.set(JOURNAL_KEYS.tab, 'agenda');
  for (const [legacyKey, journalKey] of LEGACY_KEYS[from]) {
    const value = params.get(legacyKey);
    if (value !== null) search.set(journalKey, value);
  }
  return search;
}
