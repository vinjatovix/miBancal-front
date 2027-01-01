export const AGENDA_POLLING_INTERVAL_MS = 3000;
export const AGENDA_MAX_POLLING_ATTEMPTS = 5;
export const AGENDA_POLLING_TIMEOUT_MS = 15000;

export interface ReminderComparisonItem {
  readonly id: string;
  readonly status: string;
  readonly scheduledDate: string;
}

export function hasAgendaChanged(
  reference: readonly ReminderComparisonItem[],
  current: readonly ReminderComparisonItem[]
): boolean {
  if (reference.length !== current.length) return true;
  const refMap = new Map(reference.map((item) => [item.id, item]));
  for (const item of current) {
    const prev = refMap.get(item.id);
    if (!prev) return true;
    if (
      prev.status !== item.status ||
      prev.scheduledDate !== item.scheduledDate
    ) {
      return true;
    }
  }
  return false;
}
