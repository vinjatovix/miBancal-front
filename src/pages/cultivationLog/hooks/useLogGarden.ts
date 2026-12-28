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
import type { Location } from '../../../types/Location/Location';
import type { CropHistoryEntry } from '../../../types/PlantInstance/CropHistory';
import type { PlantSummary } from '../../../types/Plants/PlantSummary';
import { useSharedGarden } from '../../../shared/hooks/useSharedGarden';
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
  readonly ownCropIds?: readonly string[];
  readonly sharedCropIds?: readonly string[];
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
  readonly hasNoBeds: boolean;
  readonly isSharedLoading: boolean;
  readonly sharedError: unknown;
  readonly locationsById: ReadonlyMap<string, Location>;
  readonly retryBeds: () => void;
  readonly retryHistory: () => void;
  readonly retryPlants: () => void;
  readonly retryShared: () => void;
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

  const shared = useSharedGarden();

  const { kept, discarded, isHistoryLoading, historyError, retryHistory } =
    useCropStays({
      userId,
      beds,
      cropIds: needs.cropIds,
      isBedsWaiting: isWaiting(bedsQuery, true)
    });

  const sharedStays = useCropStays({
    userId,
    beds: shared.beds,
    cropIds: needs.cropIds,
    isBedsWaiting: shared.isLoading
  });

  const allBeds = useMemo(() => [...beds, ...shared.beds], [beds, shared.beds]);
  const allKept = useMemo(
    () => [...kept, ...sharedStays.kept],
    [kept, sharedStays.kept]
  );
  const allDiscarded = useMemo(
    () => [...discarded, ...sharedStays.discarded],
    [discarded, sharedStays.discarded]
  );

  const plantIds = useMemo(
    () => plantIdsOf(allBeds, [...allKept, ...allDiscarded], needs.speciesIds),
    [allBeds, allKept, allDiscarded, needs.speciesIds]
  );
  const isHistoryLoadingCombined =
    isHistoryLoading || sharedStays.isHistoryLoading;
  const areSourcesPending =
    isHistoryLoadingCombined || shared.isLoading || needs.isAwaitingEntries;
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
    () =>
      buildLogGardenIndex({
        beds: allBeds,
        kept: allKept,
        discarded: allDiscarded,
        plants: plantsById,
        locationsById: shared.locationsById
      }),
    [allBeds, allKept, allDiscarded, plantsById, shared.locationsById]
  );

  const { refetch: refetchBeds } = bedsQuery;
  const { refetch: refetchPlants } = plantsQuery;

  const retryBeds = useCallback(() => void refetchBeds(), [refetchBeds]);
  const retryPlants = useCallback(() => void refetchPlants(), [refetchPlants]);
  const retryHistoryCombined = useCallback(() => {
    retryHistory();
    sharedStays.retryHistory();
  }, [retryHistory, sharedStays]);

  const status = bedsStatus(bedsQuery);
  const bedsError = failureOf(bedsQuery);
  const plantsError = failureOf(plantsQuery);
  const historyErrorCombined = historyError ?? sharedStays.historyError;

  const hasNoBeds =
    status === LOG_GARDEN_STATUSES.success &&
    !shared.isLoading &&
    shared.error === null &&
    allBeds.length === 0;

  return useMemo(
    () => ({
      ...index,
      plantsById,
      status,
      bedsError,
      isHistoryLoading: isHistoryLoadingCombined,
      historyError: historyErrorCombined,
      arePlantsLoading,
      plantsError,
      hasNoBeds,
      isSharedLoading: shared.isLoading,
      sharedError: shared.error,
      locationsById: shared.locationsById,
      retryBeds,
      retryHistory: retryHistoryCombined,
      retryPlants,
      retryShared: shared.retry
    }),
    [
      index,
      plantsById,
      status,
      bedsError,
      isHistoryLoadingCombined,
      historyErrorCombined,
      arePlantsLoading,
      plantsError,
      hasNoBeds,
      shared.isLoading,
      shared.error,
      shared.locationsById,
      retryBeds,
      retryHistoryCombined,
      retryPlants,
      shared.retry
    ]
  );
}
