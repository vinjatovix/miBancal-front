import { QueryBuilder } from '../shared/api/QueryBuilder';
import type {
  Anomaly,
  AnomalyListItem,
  AnomalySummary,
  CreateAnomalyRequest,
  UpdateAnomalyRequest
} from '../types/Anomaly/Anomaly';
import type { PaginatedResponse } from '../types/api';
import type { PaginationParams } from '../types/Pagination';
import { apiFetch, apiFetchWithMeta } from './api';
import {
  ANOMALY_CATALOG_FIELDS,
  ANOMALY_FIELDS_QUERY_KEY,
  ANOMALY_FILTER_QUERY_KEYS,
  ANOMALY_INCLUDE_QUERY_KEY,
  ANOMALY_INCLUDES,
  ANOMALY_LIST_FIELDS,
  ANOMALY_SLUG_IN_QUERY_KEY,
  ANOMALY_SUMMARY_FIELDS,
  anomalySortQueryKey,
  toSortedUniqueSlugs,
  type AnomalyFilterParams,
  type AnomalyListRequest
} from './anomalyListQuery';
import { PAGINATION_LIMIT_MAX, PAGINATION_QUERY_KEYS } from './listQuery';

const ANOMALIES_PATH = '/api/v1/anomalies';

function addFilters(
  query: QueryBuilder,
  filters: AnomalyFilterParams
): QueryBuilder {
  const fields = Object.keys(ANOMALY_FILTER_QUERY_KEYS) as Array<
    keyof AnomalyFilterParams
  >;
  return fields.reduce(
    (built, field) =>
      built.add(ANOMALY_FILTER_QUERY_KEYS[field], filters[field]?.trim()),
    query
  );
}

function addPagination(
  query: QueryBuilder,
  pagination: PaginationParams
): QueryBuilder {
  return query
    .add(PAGINATION_QUERY_KEYS.page, pagination.page)
    .add(PAGINATION_QUERY_KEYS.limit, pagination.limit);
}

export function getAnomalyList({
  filters,
  pagination,
  sort,
  fields = ANOMALY_LIST_FIELDS
}: AnomalyListRequest): Promise<PaginatedResponse<AnomalyListItem>> {
  const query = addPagination(
    addFilters(QueryBuilder.create(), filters),
    pagination
  )
    .add(anomalySortQueryKey(sort.field), sort.direction)
    .add(ANOMALY_FIELDS_QUERY_KEY, fields.join(','))
    .build();

  return apiFetch(`${ANOMALIES_PATH}?${query}`);
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size)
  );
}

async function getAnomalySummaryChunk(
  slugs: readonly string[]
): Promise<AnomalySummary[]> {
  const query = QueryBuilder.create()
    .add(ANOMALY_SLUG_IN_QUERY_KEY, slugs.join(','))
    .add(ANOMALY_FIELDS_QUERY_KEY, ANOMALY_SUMMARY_FIELDS.join(','))
    .add(PAGINATION_QUERY_KEYS.limit, PAGINATION_LIMIT_MAX)
    .build();
  const response = await apiFetch<PaginatedResponse<AnomalySummary>>(
    `${ANOMALIES_PATH}?${query}`
  );
  return response.data;
}

export async function getAnomalySummariesBySlugs(
  slugs: readonly string[]
): Promise<AnomalySummary[]> {
  const chunks = chunk(toSortedUniqueSlugs(slugs), PAGINATION_LIMIT_MAX);
  const responses = await Promise.all(chunks.map(getAnomalySummaryChunk));
  return responses.flat();
}

function getAnomalyCatalogPage(
  page: number
): Promise<PaginatedResponse<AnomalySummary>> {
  const query = QueryBuilder.create()
    .add(ANOMALY_FIELDS_QUERY_KEY, ANOMALY_CATALOG_FIELDS.join(','))
    .add(anomalySortQueryKey('name'), 'asc')
    .add(PAGINATION_QUERY_KEYS.page, page)
    .add(PAGINATION_QUERY_KEYS.limit, PAGINATION_LIMIT_MAX)
    .build();
  return apiFetch(`${ANOMALIES_PATH}?${query}`);
}

export async function getAnomalyCatalogSummaries(): Promise<AnomalySummary[]> {
  const firstPage = await getAnomalyCatalogPage(1);
  const remainingPageNumbers = Array.from(
    { length: Math.max(firstPage.pagination.totalPages - 1, 0) },
    (_, index) => index + 2
  );
  const remainingPages = await Promise.all(
    remainingPageNumbers.map(getAnomalyCatalogPage)
  );
  return [firstPage, ...remainingPages].flatMap((page) => page.data);
}

export function getAnomalyBySlug(slug: string): Promise<Anomaly> {
  const query = QueryBuilder.create()
    .add(ANOMALY_INCLUDE_QUERY_KEY, ANOMALY_INCLUDES.remedies)
    .build();
  return apiFetch<Anomaly>(`${ANOMALIES_PATH}/${slug}?${query}`);
}

export interface AnomalyWithMeta {
  readonly anomaly: Anomaly;
  readonly etag: string;
}

export async function getAnomalyForEdit(
  idOrSlug: string
): Promise<AnomalyWithMeta> {
  const { data, etag } = await apiFetchWithMeta<Anomaly>(
    `${ANOMALIES_PATH}/${idOrSlug}`
  );
  return { anomaly: data, etag: etag ?? '' };
}

export async function createAnomaly(
  anomaly: CreateAnomalyRequest
): Promise<AnomalyWithMeta> {
  const payload: CreateAnomalyRequest = {
    ...anomaly,
    id: anomaly.id || crypto.randomUUID()
  };
  const { data, etag } = await apiFetchWithMeta<Anomaly>(ANOMALIES_PATH, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return { anomaly: data, etag: etag ?? '' };
}

export async function updateAnomaly(
  idOrSlug: string,
  patch: UpdateAnomalyRequest,
  etag: string
): Promise<AnomalyWithMeta> {
  const { data, etag: nextEtag } = await apiFetchWithMeta<Anomaly>(
    `${ANOMALIES_PATH}/${idOrSlug}`,
    {
      method: 'PATCH',
      headers: { 'If-Match': etag },
      body: JSON.stringify(patch)
    }
  );
  return { anomaly: data, etag: nextEtag ?? '' };
}

export async function deleteAnomaly(
  idOrSlug: string,
  etag: string
): Promise<void> {
  await apiFetchWithMeta<void>(`${ANOMALIES_PATH}/${idOrSlug}`, {
    method: 'DELETE',
    headers: { 'If-Match': etag }
  });
}
