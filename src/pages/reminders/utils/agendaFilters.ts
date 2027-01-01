import {
  REMINDER_PAGE_SIZE,
  type ReminderListRequest
} from '../../../services/reminderListQuery';
import type { LocationPermission } from '../../../types/Location/Location';
import type {
  ReminderStatus,
  ReminderType
} from '../../../types/Reminder/Reminder';
import { isReminderStatus } from '../../../types/Reminder/reminderValues';

export const ANY_AGENDA_STATUS = 'all';

export type AgendaStatusFilter = ReminderStatus | typeof ANY_AGENDA_STATUS;

export interface AgendaFilters {
  readonly status: AgendaStatusFilter;
  readonly type?: ReminderType;
  readonly bedId?: string;
  readonly permission?: LocationPermission;
  readonly from?: string;
  readonly to?: string;
}

export type AgendaPanelFilters = Omit<AgendaFilters, 'bedId' | 'permission'>;

export const DEFAULT_AGENDA_STATUS: AgendaStatusFilter = 'pending';

export function isAgendaStatus(value: string): value is AgendaStatusFilter {
  return value === ANY_AGENDA_STATUS || isReminderStatus(value);
}

export function countActiveFilters(filters: AgendaPanelFilters): number {
  return [
    filters.status !== DEFAULT_AGENDA_STATUS,
    filters.type !== undefined,
    filters.from !== undefined,
    filters.to !== undefined
  ].filter(Boolean).length;
}

export function hasActiveFilters(filters: AgendaPanelFilters): boolean {
  return countActiveFilters(filters) > 0;
}

export function toReminderListRequest(
  filters: AgendaFilters,
  page: number
): ReminderListRequest {
  return {
    status: filters.status === ANY_AGENDA_STATUS ? undefined : filters.status,
    type: filters.type,
    bedId: filters.bedId,
    permission: filters.permission,
    scheduledFrom: filters.from,
    scheduledTo: filters.to,
    page,
    limit: REMINDER_PAGE_SIZE
  };
}
