export const CULTIVATION_LOG_TITLE_ID = 'cultivation-log-title';

export function logEntryCardId(entryId: string): string {
  return `log-entry-${entryId}`;
}

export function focusLogEntry(entryId: string): boolean {
  const card = document.getElementById(logEntryCardId(entryId));
  if (!card) return false;
  card.focus();
  return true;
}
