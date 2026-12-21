import type { CultivationLogListRequest } from '../../../services/cultivationLogListQuery';
import { isUuid } from '../../../shared/utils/isUuid';
import {
  isLogType,
  type LogType
} from '../../../types/CultivationLog/cultivationLogValues';

export interface CultivationLogFilters {
  readonly type?: LogType;
  readonly bedId?: string;
  readonly plantInstanceId?: string;
}

export interface ReadLogFilters {
  readonly filters: CultivationLogFilters;
  readonly isClean: boolean;
}

const URL_KEYS = {
  type: 'type',
  bedId: 'bed',
  plantInstanceId: 'crop'
} as const satisfies Record<keyof CultivationLogFilters, string>;

const KNOWN_KEYS: ReadonlySet<string> = new Set(Object.values(URL_KEYS));

function uuidOrNothing(value: string | null): string | undefined {
  return value !== null && isUuid(value) ? value : undefined;
}

function present(filters: CultivationLogFilters): CultivationLogFilters {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined)
  );
}

export function readLogFilters(params: URLSearchParams): ReadLogFilters {
  const type = params.get(URL_KEYS.type);
  const filters = present({
    type: isLogType(type) ? type : undefined,
    bedId: uuidOrNothing(params.get(URL_KEYS.bedId)),
    plantInstanceId: uuidOrNothing(params.get(URL_KEYS.plantInstanceId))
  });
  const keys = [...params.keys()];
  const isClean =
    keys.every((key) => KNOWN_KEYS.has(key)) &&
    keys.length === Object.keys(filters).length;
  return { filters, isClean };
}

export function writeLogFilters(
  filters: CultivationLogFilters
): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of Object.keys(URL_KEYS) as (keyof CultivationLogFilters)[]) {
    const value = filters[key];
    if (value !== undefined) params.set(URL_KEYS[key], value);
  }
  return params;
}

export function countLogFilters(filters: CultivationLogFilters): number {
  return Object.keys(present(filters)).length;
}

export function changeBedFilter(
  filters: CultivationLogFilters,
  bedId: string | undefined,
  bedOfCrop: (plantInstanceId: string) => string | undefined
): CultivationLogFilters {
  const crop = filters.plantInstanceId;
  const keepsCrop =
    bedId === undefined || crop === undefined || bedOfCrop(crop) === bedId;
  return {
    ...filters,
    bedId,
    plantInstanceId: keepsCrop ? crop : undefined
  };
}

export function toCultivationLogListRequest(
  filters: CultivationLogFilters,
  cursor: string | undefined
): CultivationLogListRequest {
  return { ...present(filters), cursor };
}
