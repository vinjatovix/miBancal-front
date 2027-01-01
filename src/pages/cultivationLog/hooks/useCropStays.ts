import {
  skipToken,
  useQuery,
  type UseQueryResult
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { getCropHistory } from '../../../services/cropHistory.service';
import {
  CROP_HISTORY_KINDS,
  type CropHistoryKind
} from '../../../services/cropHistoryListQuery';
import { plantInstanceKeys } from '../../../shared/reactQuery/plantInstanceKeys';
import { LOCATION_QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import { activeCropsOf } from '../../../shared/utils/gardenLookup';
import type { Bed } from '../../../types/Bed/Bed';
import type { CropHistoryEntry } from '../../../types/PlantInstance/CropHistory';

export interface CropStaysNeeds {
  readonly userId: string;
  readonly beds: readonly Bed[];
  readonly cropIds: readonly string[];
  readonly isBedsWaiting?: boolean;
}

export interface CropStays {
  readonly kept: readonly CropHistoryEntry[];
  readonly discarded: readonly CropHistoryEntry[];
  readonly isHistoryLoading: boolean;
  readonly historyError: unknown;
  readonly retryHistory: () => void;
}

const NO_STAYS: readonly CropHistoryEntry[] = [];

function failureOf(query: UseQueryResult): unknown {
  return query.data === undefined ? query.error : null;
}

function isWaiting(query: UseQueryResult, isWanted: boolean): boolean {
  return isWanted && query.isPending && failureOf(query) === null;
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

export function useCropStays({
  userId,
  beds,
  cropIds,
  isBedsWaiting = false
}: CropStaysNeeds): CropStays {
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
    keptQuery.isSuccess && missingCropIds(cropIds, beds, kept).length > 0;
  const discardedQuery = useCropHistory(
    userId,
    bedIds,
    CROP_HISTORY_KINDS.discarded,
    hasMissingCrops
  );
  const discarded = discardedQuery.data ?? NO_STAYS;
  const isHistoryLoading =
    isBedsWaiting ||
    isWaiting(keptQuery, hasBeds) ||
    isWaiting(discardedQuery, hasMissingCrops);

  const { refetch: refetchKept } = keptQuery;
  const { refetch: refetchDiscarded } = discardedQuery;
  const retryHistory = useCallback(() => {
    if (hasBeds) void refetchKept();
    if (hasMissingCrops) void refetchDiscarded();
  }, [hasBeds, refetchKept, hasMissingCrops, refetchDiscarded]);

  const historyError = failureOf(keptQuery) ?? failureOf(discardedQuery);

  return useMemo(
    () => ({
      kept,
      discarded,
      isHistoryLoading,
      historyError,
      retryHistory
    }),
    [kept, discarded, isHistoryLoading, historyError, retryHistory]
  );
}
