import {
  REMINDER_PAGE_SIZE,
  type ReminderListRequest
} from '../../../services/reminderListQuery';
import { isCalendarDate } from '../../../shared/utils/calendarDay';
import { isUuid } from '../../../shared/utils/isUuid';
import type {
  ReminderStatus,
  ReminderType
} from '../../../types/Reminder/Reminder';
import {
  isReminderStatus,
  isReminderType
} from '../../../types/Reminder/reminderValues';

export type AgendaStatusFilter = ReminderStatus | 'all';

export interface AgendaFilters {
  readonly status: AgendaStatusFilter;
  readonly type?: ReminderType;
  readonly bedId?: string;
  readonly from?: string;
  readonly to?: string;
}

export type AgendaUrlParam = 'status' | 'type' | 'bed' | 'from' | 'to';

export interface ParsedAgendaFilters {
  readonly filters: AgendaFilters;
  readonly discarded: readonly AgendaUrlParam[];
}

export type DateRangeCheck = { ok: true } | { ok: false; field: 'from' };

export const DEFAULT_AGENDA_STATUS: AgendaStatusFilter = 'pending';

interface ParamReading<T> {
  readonly value?: T;
  readonly discarded: boolean;
}

function readParam<T extends string>(
  raw: string | null,
  isValid: (value: string) => value is T
): ParamReading<T> {
  if (raw === null) return { discarded: false };
  return isValid(raw) ? { value: raw, discarded: false } : { discarded: true };
}

function isAgendaStatus(value: string): value is AgendaStatusFilter {
  return value === 'all' || isReminderStatus(value);
}

function isCalendarDay(value: string): value is string {
  return isCalendarDate(value);
}

function bedValidator(activeBedIds?: readonly string[]) {
  return (value: string): value is string =>
    isUuid(value) && (!activeBedIds || activeBedIds.includes(value));
}

function readDates(searchParams: URLSearchParams) {
  const from = readParam(searchParams.get('from'), isCalendarDay);
  const to = readParam(searchParams.get('to'), isCalendarDay);
  if (validateDateRange(from.value, to.value).ok) return { from, to };
  return {
    from: { discarded: true },
    to: { discarded: true }
  } satisfies Record<'from' | 'to', ParamReading<string>>;
}

export function parseAgendaFilters(
  searchParams: URLSearchParams,
  activeBedIds?: readonly string[]
): ParsedAgendaFilters {
  const readings = {
    status: readParam(searchParams.get('status'), isAgendaStatus),
    type: readParam(searchParams.get('type'), isReminderType),
    bed: readParam(searchParams.get('bed'), bedValidator(activeBedIds)),
    ...readDates(searchParams)
  };
  const discarded = (Object.keys(readings) as AgendaUrlParam[]).filter(
    (param) => readings[param].discarded
  );
  return {
    filters: {
      status: readings.status.value ?? DEFAULT_AGENDA_STATUS,
      type: readings.type.value,
      bedId: readings.bed.value,
      from: readings.from.value,
      to: readings.to.value
    },
    discarded
  };
}

export function serializeAgendaFilters(
  filters: AgendaFilters
): URLSearchParams {
  const entries: [AgendaUrlParam, string | undefined][] = [
    [
      'status',
      filters.status === DEFAULT_AGENDA_STATUS ? undefined : filters.status
    ],
    ['type', filters.type],
    ['bed', filters.bedId],
    ['from', filters.from],
    ['to', filters.to]
  ];
  const params = new URLSearchParams();
  for (const [param, value] of entries) {
    if (value !== undefined) params.set(param, value);
  }
  return params;
}

export function validateDateRange(from?: string, to?: string): DateRangeCheck {
  if (from === undefined || to === undefined || from <= to) return { ok: true };
  return { ok: false, field: 'from' };
}

export function countActiveFilters(filters: AgendaFilters): number {
  return [
    filters.status !== DEFAULT_AGENDA_STATUS,
    filters.type !== undefined,
    filters.bedId !== undefined,
    filters.from !== undefined,
    filters.to !== undefined
  ].filter(Boolean).length;
}

export function hasActiveFilters(filters: AgendaFilters): boolean {
  return countActiveFilters(filters) > 0;
}

export function toReminderListRequest(
  filters: AgendaFilters,
  page: number
): ReminderListRequest {
  return {
    status: filters.status === 'all' ? undefined : filters.status,
    type: filters.type,
    bedId: filters.bedId,
    scheduledFrom: filters.from,
    scheduledTo: filters.to,
    page,
    limit: REMINDER_PAGE_SIZE
  };
}
