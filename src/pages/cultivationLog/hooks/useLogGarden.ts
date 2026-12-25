import {
  keepPreviousData,
  skipToken,
  useQuery,
  type UseQueryResult
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { getBedList } from '../../../services/beds.service';
import { getCropHistory } from '../../../services/cropHistory.service';
import {
  CROP_HISTORY_KINDS,
  type CropHistoryKind
} from '../../../services/cropHistoryListQuery';
import { getPlantSummariesByIds } from '../../../services/plants.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { bedKeys } from '../../../shared/reactQuery/bedKeys';
import { plantInstanceKeys } from '../../../shared/reactQuery/plantInstanceKeys';
import { plantKeys } from '../../../shared/reactQuery/plantKeys';
import {
  LOCATION_QUERY_DEFAULTS,
  QUERY_DEFAULTS
} from '../../../shared/reactQuery/queryDefaults';
import { usePlantRoleScope } from '../../../shared/reactQuery/usePlantRoleScope';
import { activeCropsOf } from '../../../shared/utils/gardenLookup';
import { sortedUniqueIds } from '../../../shared/utils/sortedUniqueIds';
import type { Bed } from '../../../types/Bed/Bed';
import type { CropHistoryEntry } from '../../../types/PlantInstance/CropHistory';
import type { PlantSummary } from '../../../types/Plants/PlantSummary';
import {
  buildLogGardenIndex,
  LOG_GARDEN_STATUSES,
  type LogGardenIndex,
  type LogGardenStatus
} from '../utils/logGarden';

export interface LogGardenNeeds {
  readonly speciesIds: readonly string[];
  readonly cropIds: readonly string[];
  readonly isAwaitingEntries: boolean;
}

export interface LogGarden extends LogGardenIndex {
  readonly plantsById: ReadonlyMap<string, PlantSummary>;
  readonly status: LogGardenStatus;
  readonly bedsError: unknown;
  readonly isHistoryLoading: boolean;
  readonly historyError: unknown;
  readonly arePlantsLoading: boolean;
  readonly plantsError: unknown;
  readonly retryBeds: () => void;
  readonly retryHistory: () => void;
  readonly retryPlants: () => void;
}

const NO_BEDS: readonly Bed[] = [];
const NO_STAYS: readonly CropHistoryEntry[] = [];
const NO_PLANTS: ReadonlyMap<string, PlantSummary> = new Map();

function failureOf(query: UseQueryResult): unknown {
  return query.data === undefined ? query.error : null;
}

function isWaiting(query: UseQueryResult, isWanted: boolean): boolean {
  return isWanted && query.isPending && failureOf(query) === null;
}

function bedsStatus(query: UseQueryResult): LogGardenStatus {
  if (failureOf(query) !== null) return LOG_GARDEN_STATUSES.error;
  return query.isPending
    ? LOG_GARDEN_STATUSES.loading
    : LOG_GARDEN_STATUSES.success;
}

function useCropHistory(
  userId: string,
  bedIds: readonly string[],
  kind: CropHistoryKind,
  isWanted: boolean
) {
  return useQuery({
    queryKey: plantInstanceKeys.history(userId, bedIds, kind),
    queryFn: isWanted ? () => getCropHistory(bedIds, kind) : skipToken,
    ...LOCATION_QUERY_DEFAULTS
  });
}

function missingCropIds(
  cropIds: readonly string[],
  beds: readonly Bed[],
  kept: readonly CropHistoryEntry[]
): readonly string[] {
  const known = new Set([
    ...activeCropsOf(beds).map((crop) => crop.id),
    ...kept.map((stay) => stay.plantInstanceId)
  ]);
  return cropIds.filter((id) => !known.has(id));
}

function plantIdsOf(
  beds: readonly Bed[],
  stays: readonly CropHistoryEntry[],
  speciesIds: readonly string[]
): string[] {
  return sortedUniqueIds([
    ...activeCropsOf(beds).map((crop) => crop.plantId),
    ...stays.map((stay) => stay.plantId),
    ...speciesIds
  ]);
}

export function useLogGarden(needs: LogGardenNeeds): LogGarden {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const scope = usePlantRoleScope();

  const bedsQuery = useQuery({
    queryKey: bedKeys.withCrops(userId),
    queryFn: () => getBedList({ include: 'location,plantInstances' }),
    enabled: Boolean(userId),
    ...LOCATION_QUERY_DEFAULTS
  });
  const beds = bedsQuery.data ?? NO_BEDS;
  const bedIds = useMemo(
    () => beds.filter((bed) => bed.deleted !== true).map((bed) => bed.id),
    [beds]
  );
  const hasBeds = bedIds.length > 0;

  const keptQuery = useCropHistory(
    userId,
    bedIds,
    CROP_HISTORY_KINDS.kept,
    hasBeds
  );
  const kept = keptQuery.data ?? NO_STAYS;
  const hasMissingCrops =
    keptQuery.isSuccess && missingCropIds(needs.cropIds, beds, kept).length > 0;
  const discardedQuery = useCropHistory(
    userId,
    bedIds,
    CROP_HISTORY_KINDS.discarded,
    hasMissingCrops
  );
  const discarded = discardedQuery.data ?? NO_STAYS;
  const isHistoryLoading =
    isWaiting(bedsQuery, true) ||
    isWaiting(keptQuery, hasBeds) ||
    isWaiting(discardedQuery, hasMissingCrops);

  const plantIds = useMemo(
    () => plantIdsOf(beds, [...kept, ...discarded], needs.speciesIds),
    [beds, kept, discarded, needs.speciesIds]
  );
  const areSourcesPending = isHistoryLoading || needs.isAwaitingEntries;
  const canAskPlants = !areSourcesPending && plantIds.length > 0;
  const plantsQuery = useQuery({
    queryKey: plantKeys.summariesByIds(plantIds, scope),
    queryFn: canAskPlants ? () => getPlantSummariesByIds(plantIds) : skipToken,
    placeholderData: keepPreviousData,
    ...QUERY_DEFAULTS
  });
  const plantsById = plantsQuery.data ?? NO_PLANTS;
  const arePlantsLoading =
    failureOf(plantsQuery) === null &&
    (areSourcesPending ||
      (plantIds.length > 0 &&
        (plantsQuery.isPending || plantsQuery.isPlaceholderData)));

  const index = useMemo(
    () => buildLogGardenIndex({ beds, kept, discarded, plants: plantsById }),
    [beds, kept, discarded, plantsById]
  );

  const { refetch: refetchBeds } = bedsQuery;
  const { refetch: refetchKept } = keptQuery;
  const { refetch: refetchDiscarded } = discardedQuery;
  const { refetch: refetchPlants } = plantsQuery;
  const retryHistory = useCallback(() => {
    void refetchKept();
    if (hasMissingCrops) void refetchDiscarded();
  }, [refetchKept, refetchDiscarded, hasMissingCrops]);

  const retryBeds = useCallback(() => void refetchBeds(), [refetchBeds]);
  const retryPlants = useCallback(() => void refetchPlants(), [refetchPlants]);
  const status = bedsStatus(bedsQuery);
  const bedsError = failureOf(bedsQuery);
  const historyError = failureOf(keptQuery) ?? failureOf(discardedQuery);
  const plantsError = failureOf(plantsQuery);

  return useMemo(
    () => ({
      ...index,
      plantsById,
      status,
      bedsError,
      isHistoryLoading,
      historyError,
      arePlantsLoading,
      plantsError,
      retryBeds,
      retryHistory,
      retryPlants
    }),
    [
      index,
      plantsById,
      status,
      bedsError,
      isHistoryLoading,
      historyError,
      arePlantsLoading,
      plantsError,
      retryBeds,
      retryHistory,
      retryPlants
    ]
  );
}
