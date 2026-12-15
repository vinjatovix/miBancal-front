import { calendarDaysBetween } from '../../../shared/utils/calendarDay';
import type {
  Reminder,
  ReminderListPage
} from '../../../types/Reminder/Reminder';
import type { AgendaStatusFilter } from './agendaFilters';
import type { ReminderView } from './reminderView';

export interface AgendaItem {
  readonly view: ReminderView;
  readonly isOverdue: boolean;
}

export type AgendaGroup =
  | {
      readonly kind: 'overdue';
      readonly key: 'overdue';
      readonly items: AgendaItem[];
    }
  | {
      readonly kind: 'today';
      readonly key: string;
      readonly date: string;
      readonly items: AgendaItem[];
    }
  | {
      readonly kind: 'day';
      readonly key: string;
      readonly date: string;
      readonly isTomorrow: boolean;
      readonly items: AgendaItem[];
    };

function dayGroup(
  date: string,
  today: string,
  items: AgendaItem[]
): AgendaGroup {
  const key = `day-${date}`;
  if (date === today) return { kind: 'today', key, date, items };
  return {
    kind: 'day',
    key,
    date,
    isTomorrow: calendarDaysBetween(today, date) === 1,
    items
  };
}

function itemsByDay(items: readonly AgendaItem[]): Map<string, AgendaItem[]> {
  const byDay = new Map<string, AgendaItem[]>();
  for (const item of items) {
    const date = item.view.scheduledDate;
    const existing = byDay.get(date);
    if (existing) {
      existing.push(item);
    } else {
      byDay.set(date, [item]);
    }
  }
  return byDay;
}

function dayGroups(items: readonly AgendaItem[], today: string): AgendaGroup[] {
  return [...itemsByDay(items)]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, dayItems]) => dayGroup(date, today, dayItems));
}

function groupPending(
  views: readonly ReminderView[],
  today: string
): AgendaGroup[] {
  const items = views.map((view) => ({ view, isOverdue: false }));
  const overdue = items.filter((item) => item.view.scheduledDate < today);
  const upcoming = items.filter((item) => item.view.scheduledDate >= today);
  const overdueGroup: AgendaGroup[] =
    overdue.length > 0
      ? [{ kind: 'overdue', key: 'overdue', items: overdue }]
      : [];
  return [...overdueGroup, ...dayGroups(upcoming, today)];
}

function isPastPending(view: ReminderView, today: string): boolean {
  return view.status === 'pending' && view.scheduledDate < today;
}

export function groupAgenda(
  views: readonly ReminderView[],
  today: string,
  status: AgendaStatusFilter
): AgendaGroup[] {
  if (status === 'pending') return groupPending(views, today);
  const items = views.map((view) => ({
    view,
    isOverdue: isPastPending(view, today)
  }));
  return dayGroups(items, today);
}

export function dedupeById(pages: readonly ReminderListPage[]): Reminder[] {
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.data)
    .filter((reminder) => {
      if (seen.has(reminder.id)) return false;
      seen.add(reminder.id);
      return true;
    });
}
