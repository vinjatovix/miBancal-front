import {
  skipToken,
  useInfiniteQuery,
  type InfiniteData,
  type UseInfiniteQueryResult
} from '@tanstack/react-query';
import { useMemo } from 'react';

import { getCultivationLogPage } from '../../../services/cultivationLog.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { cultivationLogKeys } from '../../../shared/reactQuery/cultivationLogKeys';
import { CULTIVATION_LOG_QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import type {
  CultivationLogEntry,
  CultivationLogPage
} from '../../../types/CultivationLog/CultivationLogEntry';
import { LOG_TYPES } from '../../../types/CultivationLog/cultivationLogValues';
import { LOCATION_PERMISSIONS } from '../../../types/Location/Location';
import {
  toCultivationLogListRequest,
  type CultivationLogFilters
} from '../utils/cultivationLogFilters';
import {
  entriesOfPages,
  groupEntriesByDay,
  type LogDayGroup
} from '../utils/logDayGroups';
import { toLogEntryView, type LogEntryView } from '../utils/logEntryView';
import type { LogNames } from '../utils/logNames';
import { recordedSpeciesIds } from '../utils/logRecordedNames';
import { useLogCatalogs, type LogCatalogs } from './useLogCatalogs';
import { useLogGarden, type LogGarden } from './useLogGarden';

export interface UseCultivationLogReturn {
  readonly query: UseInfiniteQueryResult<InfiniteData<CultivationLogPage>>;
  readonly garden: LogGarden;
  readonly catalogs: LogCatalogs;
  readonly views: readonly LogEntryView[];
  readonly groups: readonly LogDayGroup<LogEntryView>[];
  readonly hasNameErrors: boolean;
  readonly retryNames: () => void;
}

const NO_ENTRIES: readonly CultivationLogEntry[] = [];

function uniqueOf(values: readonly (string | undefined)[]): string[] {
  return [...new Set(values.filter((value) => value !== undefined))];
}

function productSlugOf(entry: CultivationLogEntry): string | undefined {
  if (
    entry.type !== LOG_TYPES.fertilization &&
    entry.type !== LOG_TYPES.treatment
  ) {
    return undefined;
  }
  const product: Partial<Record<string, unknown>> = {
    ...entry.details.product
  };
  return typeof product.gardenInputSlug === 'string'
    ? product.gardenInputSlug
    : undefined;
}

function anomalySlugOf(entry: CultivationLogEntry): string | undefined {
  if (entry.type === LOG_TYPES.recovery || entry.type === LOG_TYPES.treatment) {
    return entry.details.anomalySlug;
  }
  return undefined;
}

function isSharedEntry(entry: CultivationLogEntry): boolean {
  return entry.permission === LOCATION_PERMISSIONS.editor;
}

function withFilteredCrop(
  cropIds: readonly string[],
  otherCropIds: readonly string[],
  filteredCropId: string | undefined
): readonly string[] {
  const isElsewhere =
    filteredCropId !== undefined && otherCropIds.includes(filteredCropId);
  return isElsewhere ? cropIds : uniqueOf([...cropIds, filteredCropId]);
}

function cropIdsOfEntry(entry: CultivationLogEntry): readonly string[] {
  if ('plantInstanceIds' in entry && entry.plantInstanceIds) {
    return entry.plantInstanceIds;
  }
  if ('plantInstanceId' in entry && entry.plantInstanceId) {
    return [entry.plantInstanceId];
  }
  return [];
}

function namedIn(entries: readonly CultivationLogEntry[]) {
  const ownEntries = entries.filter((entry) => !isSharedEntry(entry));
  const sharedEntries = entries.filter(isSharedEntry);
  return {
    speciesIds: uniqueOf(
      entries.flatMap((entry) => [
        'plantId' in entry ? entry.plantId : undefined,
        ...recordedSpeciesIds(entry)
      ])
    ),
    ownCropIds: uniqueOf(ownEntries.flatMap(cropIdsOfEntry)),
    sharedCropIds: uniqueOf(sharedEntries.flatMap(cropIdsOfEntry)),
    namesInputs: entries.some((entry) => productSlugOf(entry) !== undefined),
    namesAnomalies: entries.some((entry) => anomalySlugOf(entry) !== undefined)
  };
}

function nextCursor(lastPage: CultivationLogPage): string | undefined {
  return lastPage.pagination.nextCursor;
}

export function toLogNames(garden: LogGarden, catalogs: LogCatalogs): LogNames {
  return {
    bedsById: garden.bedsById,
    cropsById: garden.cropsById,
    plantsById: garden.plantsById,
    bedsStatus: garden.status,
    areSharedBedsLoading: garden.isSharedLoading,
    areCropsLoading: garden.isHistoryLoading,
    arePlantsLoading: garden.arePlantsLoading,
    gardenInputs: catalogs.gardenInputs,
    anomalies: catalogs.anomalies
  };
}

export function useCultivationLog(
  filters: CultivationLogFilters | undefined
): UseCultivationLogReturn {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const username = user?.username;

  const query = useInfiniteQuery({
    queryKey: cultivationLogKeys.list(userId, filters ?? {}),
    queryFn: filters
      ? ({ pageParam }) =>
          getCultivationLogPage(toCultivationLogListRequest(filters, pageParam))
      : skipToken,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    enabled: Boolean(userId),
    ...CULTIVATION_LOG_QUERY_DEFAULTS
  });

  const pages = query.data?.pages;
  const entries = useMemo(
    () => (pages ? entriesOfPages(pages) : NO_ENTRIES),
    [pages]
  );
  const named = useMemo(() => namedIn(entries), [entries]);
  const ownCropIds = useMemo(
    () =>
      withFilteredCrop(
        named.ownCropIds,
        named.sharedCropIds,
        filters?.plantInstanceId
      ),
    [named, filters?.plantInstanceId]
  );
  const sharedCropIds = useMemo(
    () =>
      withFilteredCrop(
        named.sharedCropIds,
        named.ownCropIds,
        filters?.plantInstanceId
      ),
    [named, filters?.plantInstanceId]
  );
  const garden = useLogGarden({
    speciesIds: named.speciesIds,
    ownCropIds,
    sharedCropIds,
    isAwaitingEntries: query.isPending
  });
  const catalogs = useLogCatalogs({
    gardenInputs: named.namesInputs,
    anomalies: named.namesAnomalies
  });

  const { gardenInputs, anomalies } = catalogs;
  const names = useMemo(
    () => toLogNames(garden, { gardenInputs, anomalies }),
    [garden, gardenInputs, anomalies]
  );
  const views = useMemo(
    () =>
      entries.map((entry) =>
        toLogEntryView(entry, names, {
          locationsById: garden.locationsById,
          currentUsername: username
        })
      ),
    [entries, names, garden.locationsById, username]
  );
  const groups = useMemo(() => groupEntriesByDay(views), [views]);

  const sources = [
    { error: garden.bedsError, retry: garden.retryBeds },
    { error: garden.historyError, retry: garden.retryHistory },
    { error: garden.plantsError, retry: garden.retryPlants },
    catalogs.gardenInputs,
    catalogs.anomalies
  ];
  const failed = sources.filter((source) => Boolean(source.error));
  const retryNames = () => {
    failed.forEach((source) => source.retry());
  };

  return {
    query,
    garden,
    catalogs,
    views,
    groups,
    hasNameErrors: failed.length > 0,
    retryNames
  };
}
