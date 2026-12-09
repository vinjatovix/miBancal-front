import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { getBedList } from '../../../services/beds.service';
import { getPlantsByIds } from '../../../services/plants.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { bedKeys } from '../../../shared/reactQuery/bedKeys';
import { plantKeys } from '../../../shared/reactQuery/plantKeys';
import {
  LOCATION_QUERY_DEFAULTS,
  QUERY_DEFAULTS
} from '../../../shared/reactQuery/queryDefaults';
import { usePlantRoleScope } from '../../../shared/reactQuery/usePlantRoleScope';
import { sortedUniqueIds } from '../../../shared/utils/sortedUniqueIds';
import type { Bed } from '../../../types/Bed/Bed';
import type { PlantInstanceResponse } from '../../../types/PlantInstance/PlantInstance';
import type { PlantLayoutInfo } from '../../../types/Plants/PlantLayoutInfo';
import {
  buildGardenIndex,
  type BedOption,
  type CropGroup,
  type CropOption
} from '../utils/gardenLookup';

export type { BedOption, CropGroup, CropOption };

export type GardenLookupStatus = 'loading' | 'error' | 'success';

export interface GardenLookup {
  readonly beds: readonly BedOption[];
  readonly bedsById: ReadonlyMap<string, BedOption>;
  readonly cropsById: ReadonlyMap<string, CropOption>;
  readonly livingCropGroupsByBed: ReadonlyMap<string, readonly CropGroup[]>;
  readonly status: GardenLookupStatus;
  readonly error: unknown;
  readonly retry: () => void;
  readonly invalidateBedCrops: () => Promise<void>;
}

const NO_BEDS: readonly Bed[] = [];
const NO_PLANTS: ReadonlyMap<string, PlantLayoutInfo> = new Map();

function activeCrops(beds: readonly Bed[]): PlantInstanceResponse[] {
  return beds
    .filter((bed) => bed.deleted !== true)
    .flatMap((bed) => bed.plantInstances)
    .filter(
      (crop): crop is PlantInstanceResponse =>
        typeof crop !== 'string' && crop.instanceStatus === 'active'
    );
}

function lookupStatus(
  isError: boolean,
  isLoading: boolean
): GardenLookupStatus {
  if (isError) return 'error';
  return isLoading ? 'loading' : 'success';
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
  const crops = useMemo(() => activeCrops(beds), [beds]);
  const plantIds = useMemo(
    () => sortedUniqueIds(crops.map((crop) => crop.plantId)),
    [crops]
  );

  const plantsQuery = useQuery({
    queryKey: plantKeys.byIds(plantIds, scope),
    queryFn: plantIds.length > 0 ? () => getPlantsByIds(plantIds) : skipToken,
    ...QUERY_DEFAULTS
  });

  const plants = plantsQuery.data ?? NO_PLANTS;
  const index = useMemo(
    () => buildGardenIndex(beds, crops, plants),
    [beds, crops, plants]
  );

  const { refetch: refetchBeds } = bedsQuery;
  const { refetch: refetchPlants } = plantsQuery;
  const retry = useCallback(() => {
    void refetchBeds();
    if (plantIds.length > 0) void refetchPlants();
  }, [refetchBeds, refetchPlants, plantIds.length]);

  const queryClient = useQueryClient();
  const invalidateBedCrops = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: bedKeys.withCrops(userId)
      }),
    [queryClient, userId]
  );

  return {
    ...index,
    status: lookupStatus(
      bedsQuery.isError || plantsQuery.isError,
      bedsQuery.isPending || (plantIds.length > 0 && plantsQuery.isPending)
    ),
    error: bedsQuery.error ?? plantsQuery.error,
    retry,
    invalidateBedCrops
  };
}
