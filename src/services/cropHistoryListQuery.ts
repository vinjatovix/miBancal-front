import { QueryBuilder } from '../shared/api/QueryBuilder';
import type { CropStayEndReason } from '../types/PlantInstance/CropHistory';
import { PAGINATION_QUERY_KEYS } from './listQuery';

export const CROP_HISTORY_KINDS = {
  kept: 'kept',
  discarded: 'discarded'
} as const;

export type CropHistoryKind =
  (typeof CROP_HISTORY_KINDS)[keyof typeof CROP_HISTORY_KINDS];

export const CROP_HISTORY_QUERY_KEYS = {
  bedIdIn: 'filter[bedId][in]',
  endReasonIn: 'filter[endReason][in]'
} as const;

export const CROP_HISTORY_PAGE_LIMIT = 500;

const DISCARDED_END_REASONS: readonly CropStayEndReason[] = [
  'mistake',
  'not_germinated',
  'thinned'
];

export function buildCropHistoryQuery(
  bedIds: readonly string[],
  kind: CropHistoryKind,
  page: number
): string {
  return QueryBuilder.create()
    .add(CROP_HISTORY_QUERY_KEYS.bedIdIn, bedIds.join(','))
    .add(
      CROP_HISTORY_QUERY_KEYS.endReasonIn,
      kind === CROP_HISTORY_KINDS.discarded
        ? DISCARDED_END_REASONS.join(',')
        : undefined
    )
    .add(PAGINATION_QUERY_KEYS.page, page)
    .add(PAGINATION_QUERY_KEYS.limit, CROP_HISTORY_PAGE_LIMIT)
    .build();
}
