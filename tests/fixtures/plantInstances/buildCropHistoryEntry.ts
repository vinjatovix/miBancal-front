import type {
  CropHistoryEntry,
  PaginatedCropHistory
} from '../../../src/types/PlantInstance/CropHistory';
import {
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_RETIRED_CROP_ID
} from '../cultivationLog/buildCultivationLogEntry';

export function buildCropHistoryEntry(
  overrides: Partial<CropHistoryEntry> = {}
): CropHistoryEntry {
  return {
    plantInstanceId: LOG_RETIRED_CROP_ID,
    bedId: LOG_BED_ID,
    plantId: LOG_BEAN_ID,
    sownAt: '2026-04-03',
    enteredAt: '2026-04-03',
    endedAt: '2026-07-10',
    removedAt: '2026-07-10T18:00:00.000Z',
    endReason: 'harvested',
    growthStatus: 'harvested',
    ...overrides
  };
}

export function buildCropHistoryPage(
  data: readonly CropHistoryEntry[],
  page = 1,
  totalPages = 1
): PaginatedCropHistory {
  return {
    data,
    pagination: { page, limit: 500, totalPages, totalItems: data.length }
  };
}
