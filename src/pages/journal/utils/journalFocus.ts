export const JOURNAL_TITLE_ID = 'journal-title';

export function focusJournalTitle(): void {
  document.getElementById(JOURNAL_TITLE_ID)?.focus();
}
