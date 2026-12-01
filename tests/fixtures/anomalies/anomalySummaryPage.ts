import type { AnomalySummary } from '../../../src/types/Anomaly/Anomaly';
import type { PaginatedResponse } from '../../../src/types/api';

export function anomalySummaryPage(
  data: AnomalySummary[]
): PaginatedResponse<AnomalySummary> {
  return {
    data,
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: data.length }
  };
}
