import { QueryBuilder } from '../shared/api/QueryBuilder';
import type { LocationPermission } from '../types/Location/Location';
import type { ReminderStatus, ReminderType } from '../types/Reminder/Reminder';
import { PAGINATION_LIMIT_MAX, PAGINATION_QUERY_KEYS } from './listQuery';

export const REMINDER_LIST_QUERY_KEYS = {
  status: 'filter[status][eq]',
  type: 'filter[type][eq]',
  bedId: 'filter[bedId][eq]',
  permission: 'filter[permission][eq]',
  scheduledFrom: 'filter[scheduledDate][gte]',
  scheduledTo: 'filter[scheduledDate][lte]',
  plantInstanceIdsHas: 'filter[plantInstanceIds][has]',
  plantInstanceIdsHasAny: 'filter[plantInstanceIds][hasAny]',
  anomaly: 'filter[anomaly][eq]',
  sort: 'sort[scheduledDate]'
} as const;

export const REMINDER_PAGE_SIZE = 50;

const REMINDER_SORT_DIRECTION = 'asc';

export interface ReminderListRequest {
  readonly status?: ReminderStatus;
  readonly type?: ReminderType;
  readonly bedId?: string;
  readonly permission?: LocationPermission;
  readonly scheduledFrom?: string;
  readonly scheduledTo?: string;
  readonly page: number;
  readonly limit: number;
}

export function buildReminderListQuery(request: ReminderListRequest): string {
  return QueryBuilder.create()
    .add(REMINDER_LIST_QUERY_KEYS.status, request.status)
    .add(REMINDER_LIST_QUERY_KEYS.type, request.type)
    .add(REMINDER_LIST_QUERY_KEYS.bedId, request.bedId)
    .add(REMINDER_LIST_QUERY_KEYS.permission, request.permission)
    .add(REMINDER_LIST_QUERY_KEYS.scheduledFrom, request.scheduledFrom)
    .add(REMINDER_LIST_QUERY_KEYS.scheduledTo, request.scheduledTo)
    .add(REMINDER_LIST_QUERY_KEYS.sort, REMINDER_SORT_DIRECTION)
    .add(PAGINATION_QUERY_KEYS.page, request.page)
    .add(
      PAGINATION_QUERY_KEYS.limit,
      Math.min(request.limit, PAGINATION_LIMIT_MAX)
    )
    .build();
}
