import {
  keepPreviousData,
  skipToken,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { getBedList } from '../../../services/beds.service';
import { getPlantsByIds } from '../../../services/plants.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { useSharedGarden } from '../../../shared/hooks/useSharedGarden';
import { bedKeys } from '../../../shared/reactQuery/bedKeys';
import { locationKeys } from '../../../shared/reactQuery/locationKeys';
import { plantKeys } from '../../../shared/reactQuery/plantKeys';
import {
  LOCATION_QUERY_DEFAULTS,
  QUERY_DEFAULTS
} from '../../../shared/reactQuery/queryDefaults';
import { usePlantRoleScope } from '../../../shared/reactQuery/usePlantRoleScope';
import { sortedUniqueIds } from '../../../shared/utils/sortedUniqueIds';
import type { Bed } from '../../../types/Bed/Bed';
import type { Location } from '../../../types/Location/Location';
import type { PlantLayoutInfo } from '../../../types/Plants/PlantLayoutInfo';
import {
  activeCropsOf,
  buildGardenIndex,
  type BedOption,
  type CropGroup,
  type CropOption
} from '../../../shared/utils/gardenLookup';

export const GARDEN_LOOKUP_STATUSES = {
  loading: 'loading',
  error: 'error',
  success: 'success'
} as const;

export type GardenLookupStatus =
  (typeof GARDEN_LOOKUP_STATUSES)[keyof typeof GARDEN_LOOKUP_STATUSES];

export interface GardenLookup {
  readonly beds: readonly BedOption[];
  readonly bedsById: ReadonlyMap<string, BedOption>;
  readonly cropsById: ReadonlyMap<string, CropOption>;
  readonly livingCropGroupsByBed: ReadonlyMap<string, readonly CropGroup[]>;
  readonly status: GardenLookupStatus;
  readonly error: unknown;
  readonly hasNoBeds: boolean;
  readonly isSharedLoading: boolean;
  readonly areSharedNamesLoading: boolean;
  readonly sharedError: unknown;
  readonly locationsById: ReadonlyMap<string, Location>;
  readonly retry: () => void;
  readonly retryShared: () => void;
  readonly invalidateBedCrops: () => Promise<void>;
}

const NO_BEDS: readonly Bed[] = [];
const NO_PLANTS: ReadonlyMap<string, PlantLayoutInfo> = new Map();

function lookupStatus(
  isError: boolean,
  isLoading: boolean
): GardenLookupStatus {
  if (isError) return GARDEN_LOOKUP_STATUSES.error;
  return isLoading
    ? GARDEN_LOOKUP_STATUSES.loading
    : GARDEN_LOOKUP_STATUSES.success;
}

export function useReminderGardenLookup(): GardenLookup {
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
  const allBeds = useMemo(() => [...beds, ...shared.beds], [beds, shared.beds]);
  const crops = useMemo(() => activeCropsOf(allBeds), [allBeds]);
  const plantIds = useMemo(
    () => sortedUniqueIds(crops.map((crop) => crop.plantId)),
    [crops]
  );

  const plantsQuery = useQuery({
    queryKey: plantKeys.byIds(plantIds, scope),
    queryFn: plantIds.length > 0 ? () => getPlantsByIds(plantIds) : skipToken,
    placeholderData: keepPreviousData,
    ...QUERY_DEFAULTS
  });

  const plants = plantsQuery.data ?? NO_PLANTS;
  const index = useMemo(
    () => buildGardenIndex(allBeds, crops, plants, shared.locationsById),
    [allBeds, crops, plants, shared.locationsById]
  );

  const { refetch: refetchBeds } = bedsQuery;
  const { refetch: refetchPlants } = plantsQuery;
  const retry = useCallback(() => {
    void refetchBeds();
    shared.retry();
    if (plantIds.length > 0) void refetchPlants();
  }, [refetchBeds, shared, plantIds.length, refetchPlants]);

  const queryClient = useQueryClient();
  const invalidateBedCrops = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: locationKeys.lists(userId)
        }),
        queryClient.invalidateQueries({
          queryKey: bedKeys.withCrops(userId)
        })
      ]).then(() => undefined),
    [queryClient, userId]
  );

  const bedsStatus = lookupStatus(bedsQuery.isError, bedsQuery.isPending);
  const hasNoBeds =
    bedsStatus === GARDEN_LOOKUP_STATUSES.success &&
    !shared.isLoading &&
    shared.error === null &&
    allBeds.length === 0;

  return {
    ...index,
    status: lookupStatus(
      bedsQuery.isError || plantsQuery.isError,
      bedsQuery.isPending || (plantIds.length > 0 && plantsQuery.isPending)
    ),
    error: bedsQuery.error ?? plantsQuery.error,
    hasNoBeds,
    isSharedLoading: shared.isLoading,
    areSharedNamesLoading: shared.isLoading || plantsQuery.isPlaceholderData,
    sharedError: shared.error,
    locationsById: shared.locationsById,
    retry,
    retryShared: shared.retry,
    invalidateBedCrops
  };
}
