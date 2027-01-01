import { skipToken, useQuery, type InfiniteData } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getEveryCultivationLogPage } from '../../../../services/cultivationLog.service';
import { CULTIVATION_LOG_MAX_PAGE_LIMIT } from '../../../../services/cultivationLogListQuery';
import { useAuth } from '../../../../shared/auth/useAuth';
import { cultivationLogKeys } from '../../../../shared/reactQuery/cultivationLogKeys';
import { CULTIVATION_LOG_QUERY_DEFAULTS } from '../../../../shared/reactQuery/queryDefaults';
import type { CultivationLogPage } from '../../../../types/CultivationLog/CultivationLogEntry';
import { LOG_TYPES } from '../../../../types/CultivationLog/cultivationLogValues';
import type { SelectedCropDetails } from './cropDetails/selectedCropDetails';
import {
  plantingCandidates,
  plantingRange,
  withoutLoggedPlantings,
  type PlantingRange,
  type PlantingToConfirm
} from './plantingsToConfirm';

type LoggedPlantings = InfiniteData<CultivationLogPage, string | undefined>;

const NO_PLANTINGS: readonly PlantingToConfirm[] = [];

async function readLoggedPlantings(
  range: PlantingRange
): Promise<LoggedPlantings> {
  const pages = await getEveryCultivationLogPage({
    type: LOG_TYPES.seedlingPlanting,
    ...range,
    limit: CULTIVATION_LOG_MAX_PAGE_LIMIT
  });
  const cursors = pages.map(({ pagination }) => pagination.nextCursor);
  return {
    pages: [...pages],
    pageParams: [undefined, ...cursors.slice(0, -1)]
  };
}

export function usePlantingsToConfirm(
  details: SelectedCropDetails,
  today: string
): readonly PlantingToConfirm[] {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const candidates = useMemo(
    () => (userId ? plantingCandidates(details, today) : NO_PLANTINGS),
    [userId, details, today]
  );
  const range = useMemo(() => plantingRange(candidates), [candidates]);

  const { data, isLoading, isFetched } = useQuery({
    queryKey: cultivationLogKeys.plantings(userId, range ?? {}),
    queryFn: range ? () => readLoggedPlantings(range) : skipToken,
    ...CULTIVATION_LOG_QUERY_DEFAULTS
  });
  const isFirstRead = isLoading && !isFetched;

  return useMemo(
    () =>
      isFirstRead
        ? NO_PLANTINGS
        : withoutLoggedPlantings(
            candidates,
            data?.pages.flatMap((page) => page.data)
          ),
    [isFirstRead, candidates, data]
  );
}
