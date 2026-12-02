import {
  ANOMALY_CATEGORIES,
  type AnomalyCategory,
  type AnomalySummary
} from '../../../types/Anomaly/Anomaly';

export interface PlantAnomalyGroup {
  readonly category: AnomalyCategory;
  readonly items: AnomalySummary[];
}

function activeSummariesInPlantOrder(
  slugs: readonly string[],
  summaries: readonly AnomalySummary[]
): AnomalySummary[] {
  const summaryBySlug = new Map(
    summaries.map((summary) => [summary.slug, summary])
  );
  return [...new Set(slugs)]
    .map((slug) => summaryBySlug.get(slug))
    .filter(
      (summary): summary is AnomalySummary => summary?.status === 'ACTIVE'
    );
}

export function groupPlantAnomalies(
  slugs: readonly string[],
  summaries: readonly AnomalySummary[]
): PlantAnomalyGroup[] {
  const active = activeSummariesInPlantOrder(slugs, summaries);
  return ANOMALY_CATEGORIES.map((category) => ({
    category,
    items: active.filter((summary) => summary.category === category)
  })).filter((group) => group.items.length > 0);
}
