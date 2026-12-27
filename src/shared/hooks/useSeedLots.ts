import {
  skipToken,
  useQuery,
  type UseQueryResult
} from '@tanstack/react-query';

import {
  getAllSeedLotsByPlant,
  getSeedLot,
  getSeedLotPage
} from '../../services/seedLots.service';
import { SEED_LOT_PAGE_SIZE } from '../../services/seedLotListQuery';
import type { SeedLot, SeedLotListPage } from '../../types/SeedLot/SeedLot';
import { useAuth } from '../auth/useAuth';
import { QUERY_DEFAULTS } from '../reactQuery/queryDefaults';
import { DETAIL_QUERY_META } from '../reactQuery/queryMeta';
import { seedLotKeys } from '../reactQuery/seedLotKeys';

export function useSeedLotPage(
  page: number,
  plantId?: string
): UseQueryResult<SeedLotListPage> {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: seedLotKeys.list(userId, {
      page,
      ...(plantId ? { plantId } : {})
    }),
    queryFn: userId
      ? () =>
          getSeedLotPage({
            page,
            limit: SEED_LOT_PAGE_SIZE,
            plantId
          })
      : skipToken,
    enabled: Boolean(userId),
    ...QUERY_DEFAULTS
  });
}

export function usePlantSeedLots(
  plantId?: string,
  sharedLocationId?: string
): UseQueryResult<readonly SeedLot[]> {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: seedLotKeys.allOfPlant(userId, plantId ?? '', sharedLocationId),
    queryFn:
      userId && plantId
        ? () => getAllSeedLotsByPlant(plantId, sharedLocationId)
        : skipToken,
    enabled: Boolean(userId && plantId),
    ...QUERY_DEFAULTS
  });
}

export function useSeedLot(id?: string): UseQueryResult<SeedLot> {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: seedLotKeys.detail(userId, id ?? ''),
    queryFn: userId && id ? () => getSeedLot(id) : skipToken,
    enabled: Boolean(userId && id),
    meta: DETAIL_QUERY_META,
    ...QUERY_DEFAULTS
  });
}
