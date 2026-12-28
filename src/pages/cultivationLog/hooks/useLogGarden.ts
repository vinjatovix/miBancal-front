import {
  keepPreviousData,
  skipToken,
  useQuery,
  type UseQueryResult
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { getBedList } from '../../../services/beds.service';
import { getPlantSummariesByIds } from '../../../services/plants.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { bedKeys } from '../../../shared/reactQuery/bedKeys';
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
import { useCropStays } from './useCropStays';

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

  const { kept, discarded, isHistoryLoading, historyError, retryHistory } =
    useCropStays({
      userId,
      beds,
      cropIds: needs.cropIds,
      isBedsWaiting: isWaiting(bedsQuery, true)
    });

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
  const { refetch: refetchPlants } = plantsQuery;

  const retryBeds = useCallback(() => void refetchBeds(), [refetchBeds]);
  const retryPlants = useCallback(() => void refetchPlants(), [refetchPlants]);
  const status = bedsStatus(bedsQuery);
  const bedsError = failureOf(bedsQuery);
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
