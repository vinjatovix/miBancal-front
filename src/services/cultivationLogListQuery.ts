import { QueryBuilder } from '../shared/api/QueryBuilder';
import type {
  LogScope,
  LogType
} from '../types/CultivationLog/cultivationLogValues';
import type { LocationPermission } from '../types/Location/Location';
import { PAGINATION_QUERY_KEYS, type SortDirection } from './listQuery';

export const CULTIVATION_LOG_QUERY_KEYS = {
  type: 'filter[type][eq]',
  scope: 'filter[scope][eq]',
  bedId: 'filter[bedId][eq]',
  plantInstanceId: 'filter[plantInstanceId][eq]',
  permission: 'filter[permission][eq]',
  dateGte: 'filter[date][gte]',
  dateLte: 'filter[date][lte]',
  sort: 'sort[date]',
  cursor: 'pagination[cursor]'
} as const;

export const CULTIVATION_LOG_PAGE_LIMIT = 25;
export const CULTIVATION_LOG_MAX_PAGE_LIMIT = 100;

const NEWEST_FIRST: SortDirection = 'desc';

export interface CultivationLogListRequest {
  readonly type?: LogType;
  readonly scope?: LogScope;
  readonly bedId?: string;
  readonly plantInstanceId?: string;
  readonly permission?: LocationPermission;
  readonly from?: string;
  readonly to?: string;
  readonly sort?: SortDirection;
  readonly cursor?: string;
  readonly limit?: number;
}

export function buildCultivationLogListQuery(
  request: CultivationLogListRequest
): string {
  return QueryBuilder.create()
    .add(CULTIVATION_LOG_QUERY_KEYS.type, request.type)
    .add(CULTIVATION_LOG_QUERY_KEYS.scope, request.scope)
    .add(CULTIVATION_LOG_QUERY_KEYS.bedId, request.bedId)
    .add(CULTIVATION_LOG_QUERY_KEYS.plantInstanceId, request.plantInstanceId)
    .add(CULTIVATION_LOG_QUERY_KEYS.permission, request.permission)
    .add(CULTIVATION_LOG_QUERY_KEYS.dateGte, request.from)
    .add(CULTIVATION_LOG_QUERY_KEYS.dateLte, request.to)
    .add(CULTIVATION_LOG_QUERY_KEYS.sort, request.sort ?? NEWEST_FIRST)
    .add(
      PAGINATION_QUERY_KEYS.limit,
      request.limit ?? CULTIVATION_LOG_PAGE_LIMIT
    )
    .add(CULTIVATION_LOG_QUERY_KEYS.cursor, request.cursor)
    .build();
}
