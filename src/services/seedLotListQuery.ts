import { QueryBuilder } from '../shared/api/QueryBuilder';
import { PAGINATION_LIMIT_MAX, PAGINATION_QUERY_KEYS } from './listQuery';

export const SEED_LOT_LIST_QUERY_KEYS = {
  plantId: 'filter[plantId][eq]',
  plantIdIn: 'filter[plantId][in]',
  locationId: 'filter[locationId][eq]'
} as const;

export const SEED_LOT_PAGE_SIZE = 20;

export interface SeedLotListRequest {
  readonly plantId?: string;
  readonly locationId?: string;
  readonly page: number;
  readonly limit: number;
}

export function buildSeedLotListQuery(request: SeedLotListRequest): string {
  return QueryBuilder.create()
    .add(SEED_LOT_LIST_QUERY_KEYS.plantId, request.plantId)
    .add(SEED_LOT_LIST_QUERY_KEYS.locationId, request.locationId)
    .add(PAGINATION_QUERY_KEYS.page, request.page)
    .add(
      PAGINATION_QUERY_KEYS.limit,
      Math.min(request.limit, PAGINATION_LIMIT_MAX)
    )
    .build();
}
