import type { PaginationParams } from '../types/Pagination';
import type { AnomalyCategory } from '../types/Anomaly/Anomaly';
import type { SortDirection } from './listQuery';

export type AnomalyFilterParams = {
  category?: AnomalyCategory;
  remedy?: string;
};

export const ANOMALY_FILTER_QUERY_KEYS: Record<
  keyof AnomalyFilterParams,
  string
> = {
  category: 'filter[category][eq]',
  remedy: 'filter[remedy][eq]'
};

export const ANOMALY_FIELDS_QUERY_KEY = 'fields[anomalies]';

export const ANOMALY_INCLUDE_QUERY_KEY = 'include';

export const ANOMALY_INCLUDES = {
  remedies: 'remedies'
} as const;

export type AnomalyField =
  | 'id'
  | 'slug'
  | 'name'
  | 'scientificName'
  | 'category'
  | 'status'
  | 'deletedAt'
  | 'resources';

export const ANOMALY_LIST_FIELDS: readonly AnomalyField[] = [
  'slug',
  'name',
  'scientificName',
  'category',
  'status',
  'deletedAt',
  'resources'
];

export const ANOMALY_SLUG_IN_QUERY_KEY = 'filter[slug][in]';

export const ANOMALY_SUMMARY_FIELDS: readonly AnomalyField[] = [
  'slug',
  'name',
  'category',
  'status'
];

export const ANOMALY_CATALOG_FIELDS: readonly AnomalyField[] = [
  'slug',
  'name',
  'scientificName',
  'category',
  'status'
];

export function toSortedUniqueSlugs(slugs: readonly string[]): string[] {
  return [...new Set(slugs)].sort((a, b) => a.localeCompare(b));
}

export const ANOMALY_SORT_FIELDS = ['name', 'slug'] as const;

export type AnomalySortField = (typeof ANOMALY_SORT_FIELDS)[number];

export type AnomalySort = {
  readonly field: AnomalySortField;
  readonly direction: SortDirection;
};

export const DEFAULT_ANOMALY_SORT: AnomalySort = {
  field: 'name',
  direction: 'asc'
};

export type AnomalyListRequest = {
  readonly filters: AnomalyFilterParams;
  readonly pagination: PaginationParams;
  readonly sort: AnomalySort;
  readonly fields?: readonly AnomalyField[];
};

export function anomalySortQueryKey(field: AnomalySortField): string {
  return `sort[${field}]`;
}

export function isAnomalySortField(value: string): value is AnomalySortField {
  return (ANOMALY_SORT_FIELDS as readonly string[]).includes(value);
}
