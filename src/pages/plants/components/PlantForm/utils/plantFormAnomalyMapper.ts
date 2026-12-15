import { normalizeSearchText } from '../../../../../shared/utils/normalizeSearchText';
import type { AnomalySummary } from '../../../../../types/Anomaly/Anomaly';
import type { Plant } from '../../../../../types/Plants/Plant';
import type { PlantAnomalyFormRow, PlantFormState } from '../types';

export const NO_ANOMALIES: readonly string[] = [];

export function arraysEqual(
  left: readonly string[],
  right: readonly string[]
): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

export function buildCreateAnomalies(
  values: PlantFormState
): string[] | undefined {
  return values.anomalies.length > 0 ? [...values.anomalies] : undefined;
}

export function buildUpdateAnomalies(
  values: PlantFormState,
  originalPlant?: Plant
): string[] | null | undefined {
  const original = originalPlant?.anomalies ?? [];
  if (arraysEqual(values.anomalies, original)) {
    return undefined;
  }
  if (values.anomalies.length === 0) {
    return original.length > 0 ? null : undefined;
  }
  return [...values.anomalies];
}

function isActive(summary: AnomalySummary | undefined): boolean {
  return summary?.status === 'ACTIVE';
}

export function findRetiredSlugs(
  slugs: readonly string[],
  summaries: readonly AnomalySummary[]
): ReadonlySet<string> {
  const activeSlugs = new Set(
    summaries.filter(isActive).map((summary) => summary.slug)
  );
  return new Set(slugs.filter((slug) => !activeSlugs.has(slug)));
}

export function buildAnomalyFormRows(
  slugs: readonly string[],
  summaries: readonly AnomalySummary[],
  catalog: readonly AnomalySummary[],
  summariesLoaded: boolean
): PlantAnomalyFormRow[] {
  const catalogBySlug = new Map(catalog.map((entry) => [entry.slug, entry]));
  const summaryBySlug = new Map(summaries.map((entry) => [entry.slug, entry]));
  return slugs.map((slug) => {
    const known = summaryBySlug.get(slug) ?? catalogBySlug.get(slug);
    return {
      slug,
      name: known?.name,
      category: known?.category,
      isRetired: summariesLoaded && !isActive(known)
    };
  });
}

function matchesQuery(entry: AnomalySummary, normalizedQuery: string): boolean {
  return [entry.name, entry.scientificName ?? ''].some((text) =>
    normalizeSearchText(text).includes(normalizedQuery)
  );
}

export function filterAnomalyOptions(
  catalog: readonly AnomalySummary[],
  query: string,
  selectedSlugs: readonly string[]
): AnomalySummary[] {
  const normalizedQuery = normalizeSearchText(query);
  const selected = new Set(selectedSlugs);
  return catalog.filter(
    (entry) =>
      isActive(entry) &&
      !selected.has(entry.slug) &&
      matchesQuery(entry, normalizedQuery)
  );
}
