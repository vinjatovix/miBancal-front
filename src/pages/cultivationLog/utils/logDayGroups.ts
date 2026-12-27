import type {
  CultivationLogEntry,
  CultivationLogPage
} from '../../../types/CultivationLog/CultivationLogEntry';

export interface LogDayGroup<T> {
  readonly date: string;
  readonly entries: readonly T[];
}

export function entriesOfPages(
  pages: readonly CultivationLogPage[]
): readonly CultivationLogEntry[] {
  const byId = new Map<string, CultivationLogEntry>();
  for (const entry of pages.flatMap((page) => page.data)) {
    if (!byId.has(entry.id)) byId.set(entry.id, entry);
  }
  return [...byId.values()];
}

export function groupEntriesByDay<T extends { readonly date: string }>(
  entries: readonly T[]
): readonly LogDayGroup<T>[] {
  const byDay = new Map<string, T[]>();
  for (const entry of entries) {
    const sameDay = byDay.get(entry.date);
    if (sameDay) {
      sameDay.push(entry);
    } else {
      byDay.set(entry.date, [entry]);
    }
  }
  return [...byDay.entries()].map(([date, members]) => ({
    date,
    entries: members
  }));
}
