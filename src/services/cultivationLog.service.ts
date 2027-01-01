import type {
  CultivationLogEntry,
  CultivationLogPage
} from '../types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../types/CultivationLog/CultivationLogRequest';
import { apiFetch } from './api';
import {
  buildCultivationLogListQuery,
  type CultivationLogListRequest
} from './cultivationLogListQuery';

const CULTIVATION_LOG_PATH = '/api/v1/cultivation-log-entries';

function entryPath(id: string): string {
  return `${CULTIVATION_LOG_PATH}/${id}`;
}

export function getCultivationLogPage(
  request: CultivationLogListRequest
): Promise<CultivationLogPage> {
  return apiFetch(
    `${CULTIVATION_LOG_PATH}?${buildCultivationLogListQuery(request)}`
  );
}

export async function getEveryCultivationLogPage(
  request: CultivationLogListRequest
): Promise<readonly CultivationLogPage[]> {
  const page = await getCultivationLogPage(request);
  const { nextCursor } = page.pagination;
  if (!nextCursor) return [page];
  const nextPages = await getEveryCultivationLogPage({
    ...request,
    cursor: nextCursor
  });
  return [page, ...nextPages];
}

export function getCultivationLogEntry(
  id: string
): Promise<CultivationLogEntry> {
  return apiFetch(entryPath(id));
}

export function recordCultivationLogEntry(
  request: RecordCultivationLogEntryRequest
): Promise<CultivationLogEntry> {
  return apiFetch(CULTIVATION_LOG_PATH, {
    method: 'POST',
    body: JSON.stringify(request)
  });
}

export async function deleteCultivationLogEntry(id: string): Promise<void> {
  await apiFetch<void>(entryPath(id), { method: 'DELETE' });
}
