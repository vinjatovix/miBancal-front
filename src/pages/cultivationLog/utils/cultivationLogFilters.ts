import type { CultivationLogListRequest } from '../../../services/cultivationLogListQuery';
import type { LogType } from '../../../types/CultivationLog/cultivationLogValues';
import type { LocationPermission } from '../../../types/Location/Location';

export interface CultivationLogFilters {
  readonly type?: LogType;
  readonly bedId?: string;
  readonly plantInstanceId?: string;
  readonly permission?: LocationPermission;
  readonly from?: string;
  readonly to?: string;
}

export type LogPanelFilters = Omit<
  CultivationLogFilters,
  'bedId' | 'permission'
>;

function present(filters: CultivationLogFilters): CultivationLogFilters {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined)
  );
}

export function countLogFilters(filters: LogPanelFilters): number {
  return [
    filters.type,
    filters.plantInstanceId,
    filters.from,
    filters.to
  ].filter((value) => value !== undefined).length;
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
