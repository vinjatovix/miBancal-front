import type {
  CropHistoryEntry,
  PaginatedCropHistory
} from '../types/PlantInstance/CropHistory';
import { apiFetch } from './api';
import { readAllPages, toBatchGroups, type BatchGroup } from './batchRead';
import {
  buildCropHistoryQuery,
  type CropHistoryKind
} from './cropHistoryListQuery';

const CROP_HISTORY_PATH = '/api/v1/plant-instances/history';

function getCropHistoryPage(
  bedIds: BatchGroup,
  kind: CropHistoryKind,
  page: number
): Promise<PaginatedCropHistory> {
  return apiFetch(
    `${CROP_HISTORY_PATH}?${buildCropHistoryQuery(bedIds, kind, page)}`
  );
}

function stayKey(stay: CropHistoryEntry): string {
  return [stay.plantInstanceId, stay.bedId, stay.enteredAt].join('|');
}

function uniqueStays(
  stays: readonly CropHistoryEntry[]
): readonly CropHistoryEntry[] {
  return [...new Map(stays.map((stay) => [stayKey(stay), stay])).values()];
}

export async function getCropHistory(
  bedIds: readonly string[],
  kind: CropHistoryKind
): Promise<readonly CropHistoryEntry[]> {
  const groups = await Promise.all(
    toBatchGroups(bedIds).map((group) =>
      readAllPages((page) => getCropHistoryPage(group, kind, page))
    )
  );
  return uniqueStays(groups.flat());
}
