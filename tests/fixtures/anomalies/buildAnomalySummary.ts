import type { AnomalySummary } from '../../../src/types/Anomaly/Anomaly';

export function buildAnomalySummary(
  overrides: Partial<AnomalySummary> = {}
): AnomalySummary {
  return {
    slug: 'mildiu',
    name: 'Mildiu',
    category: 'disease',
    status: 'ACTIVE',
    ...overrides
  };
}

export function buildRetiredAnomalySummary(
  overrides: Partial<AnomalySummary> = {}
): AnomalySummary {
  return buildAnomalySummary({ status: 'DELETED', ...overrides });
}
